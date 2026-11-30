function cloneMap(map) {
  return new Map([...map].map(([key, value]) => [key, structuredClone(value)]));
}

export class DeterministicIngestionStore {
  constructor() {
    this.entities = new Map();
    this.providers = new Map();
    this.receipts = new Map();
    this.batches = [];
  }

  transaction(work) {
    const snapshot = {
      entities: cloneMap(this.entities),
      providers: cloneMap(this.providers),
      receipts: cloneMap(this.receipts),
      batches: structuredClone(this.batches)
    };
    try {
      const result = work(this);
      return structuredClone(result);
    } catch (error) {
      this.entities = snapshot.entities;
      this.providers = snapshot.providers;
      this.receipts = snapshot.receipts;
      this.batches = snapshot.batches;
      throw error;
    }
  }

  snapshot() {
    return {
      entities: [...this.entities.values()].map(value => structuredClone(value)).sort((a, b) => a.key.localeCompare(b.key)),
      providers: [...this.providers.values()].map(value => structuredClone(value)).sort((a, b) => a.id.localeCompare(b.id)),
      receipts: [...this.receipts.values()].map(value => structuredClone(value)).sort((a, b) => a.receipt_id.localeCompare(b.receipt_id)),
      batches: structuredClone(this.batches)
    };
  }
}
