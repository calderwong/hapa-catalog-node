import { IngestionContractError, stableDigest, validateBatch } from './contracts.mjs';
import { DeterministicIngestionStore } from './deterministic-store.mjs';

function providerStateRank(state) {
  return [state.status === 'active' ? 1 : 0, state.cursor_sequence, state.observed_at, state.provider_id];
}

function compareRank(a, b) {
  const left = providerStateRank(a);
  const right = providerStateRank(b);
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] === right[index]) continue;
    return left[index] > right[index] ? -1 : 1;
  }
  return 0;
}

function projectEntity(kind, id, providerStates) {
  const states = Object.values(providerStates).sort(compareRank);
  const active = states.filter(state => state.status === 'active');
  const selected = active[0] || states[0];
  return {
    key: `${kind}:${id}`,
    kind,
    id,
    presence: active.length ? 'active' : (states.every(state => state.status === 'tombstoned') ? 'tombstoned' : 'missing'),
    payload: selected?.payload === undefined ? null : structuredClone(selected.payload),
    selected_provider_id: selected?.provider_id || null,
    provider_states: structuredClone(providerStates)
  };
}

export class ProviderIngestionEngine {
  constructor({ store = new DeterministicIngestionStore() } = {}) {
    this.store = store;
  }

  ingest(input, { fault_after_operations = null } = {}) {
    const batch = validateBatch(input);
    const digest = stableDigest(batch);
    const receiptKey = `${batch.provider.id}:${batch.idempotency_key}`;
    const priorReceipt = this.store.receipts.get(receiptKey);
    if (priorReceipt) {
      if (priorReceipt.batch_digest !== digest) {
        throw new IngestionContractError('idempotency_conflict', 'Idempotency key was already used for a different batch', { receiptKey });
      }
      return { ...structuredClone(priorReceipt), replayed: true };
    }

    const knownProvider = this.store.providers.get(batch.provider.id);
    if (knownProvider && knownProvider.fingerprint !== batch.provider.fingerprint) {
      throw new IngestionContractError('provider_fingerprint_mismatch', 'Provider fingerprint changed for an existing provider identity');
    }
    const staleCursor = knownProvider && batch.cursor.sequence <= knownProvider.cursor.sequence;
    const staleObservation = knownProvider && Date.parse(batch.freshness.observed_at) <= Date.parse(knownProvider.freshness.observed_at);
    const safeNoopReason = batch.freshness.status === 'offline'
      ? 'offline'
      : staleCursor
        ? 'stale_or_out_of_order_cursor'
        : staleObservation
          ? 'stale_observation'
          : null;

    return this.store.transaction(store => {
      const receipt = {
        receipt_id: `ingestion:${stableDigest([batch.provider.id, batch.idempotency_key]).slice(0, 24)}`,
        provider: structuredClone(batch.provider),
        cursor: structuredClone(batch.cursor),
        idempotency_key: batch.idempotency_key,
        freshness: structuredClone(batch.freshness),
        batch_digest: digest,
        status: safeNoopReason ? 'ignored' : 'committed',
        reason: safeNoopReason,
        outcomes: { create: [], change: [], disappearance: [], tombstone: [] },
        replayed: false,
        external_writes: 0
      };

      if (!safeNoopReason) {
        let applied = 0;
        for (const operation of batch.operations) {
          const entityKey = `${operation.kind}:${operation.id}`;
          const priorEntity = store.entities.get(entityKey);
          const providerStates = structuredClone(priorEntity?.provider_states || {});
          const priorProviderState = providerStates[batch.provider.id];
          if (operation.action === 'create' && priorProviderState?.status === 'active') {
            throw new IngestionContractError('create_conflict', `${entityKey} already exists for provider ${batch.provider.id}`);
          }
          if (operation.action === 'change' && !priorProviderState) {
            throw new IngestionContractError('change_missing', `${entityKey} does not exist for provider ${batch.provider.id}`);
          }
          if (['disappearance', 'tombstone'].includes(operation.action) && !priorProviderState) {
            throw new IngestionContractError('removal_missing', `${entityKey} does not exist for provider ${batch.provider.id}`);
          }
          providerStates[batch.provider.id] = {
            provider_id: batch.provider.id,
            provider_fingerprint: batch.provider.fingerprint,
            adapter_version: batch.provider.adapter_version,
            cursor_sequence: batch.cursor.sequence,
            cursor_value: batch.cursor.value,
            observed_at: batch.freshness.observed_at,
            status: operation.action === 'tombstone' ? 'tombstoned' : operation.action === 'disappearance' ? 'missing' : 'active',
            payload: ['create', 'change'].includes(operation.action)
              ? structuredClone(operation.payload)
              : structuredClone(priorProviderState.payload)
          };
          store.entities.set(entityKey, projectEntity(operation.kind, operation.id, providerStates));
          receipt.outcomes[operation.action].push(entityKey);
          applied += 1;
          if (fault_after_operations !== null && applied >= fault_after_operations) {
            throw new Error(`Injected ingestion fault after ${applied} operation(s)`);
          }
        }
        store.providers.set(batch.provider.id, {
          id: batch.provider.id,
          fingerprint: batch.provider.fingerprint,
          adapter_version: batch.provider.adapter_version,
          cursor: structuredClone(batch.cursor),
          freshness: structuredClone(batch.freshness),
          last_batch_digest: digest
        });
      }

      store.receipts.set(receiptKey, structuredClone(receipt));
      store.batches.push(structuredClone(receipt));
      return receipt;
    });
  }
}
