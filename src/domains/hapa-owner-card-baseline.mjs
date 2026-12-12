// Versioned deltas from the July publication. These pins are constants. Reading
// a provider at runtime never updates a baseline or authorizes a new product.
const publication = {
  id: '2026-07-13-paramation-publication',
  counts: {}, fingerprints: {},
  avatar: { item_card_type_count: 33, connection_references: 25110 },
  scene: {
    assets: 5179, slots: 8665, assets_by_type: { image: 3408, video: 1771 },
    filled_slots: 5179, open_slots: 3486, required_slots: 3735,
    missing_timeline_links: 0, missing_timeline_ids: 0
  }
};

const owner = {
  id: '2026-12-11-owner-read-only',
  counts: {
    "avatar_builder.avatar_cards": 78,
    "avatar_builder.item_cards": 2477,
    "avatar_builder.avatar_inventories": 75,
    "avatar_builder.places": 91,
    "avatar_builder.scenes": 445,
    "avatar_builder.episodes": 135,
    "avatar_builder.volumes": 7,
    "avatar_builder.timelines": 4,
    "avatar_builder.tarot_cards": 213,
    "avatar_builder.tarot_sets": 2,
    "avatar_builder.song_cards": 209,
    "avatar_builder.media_records": 693,
    "identity.explicit_builder_records": 3068,
    "identity.distinct_builder_ids": 2887
  },
  fingerprints: {
    "avatar_builder_avatar": "3392dc44f32bb1d51bb5c50d062c4dedbe26be6b54808370771616778aec5752",
    "avatar_builder_item": "3cfa10b18a0894d0ff6852f9901bb229405b8c9d642fb17887f0a4761088ad30",
    "avatar_builder_inventory": "311f44b639a7e45e18f96a46666c60329ac867e02112acfd34c8179c64f0c3cd",
    "avatar_builder_scene": "7bc528f1aa3bb1ec16c482fed664f0a98748b1a5ddb59b5a9b387ccae5b4a1d5",
    "avatar_builder_tarot": "bcf62a1224db61e781ebf68d92440cd75c4d1ad5d0b4c682ba411ca9a066ac0d",
    "avatar_builder_song": "8a9cfe923aba4c073913f4de7f55413b6cb5d8edf4ddfa093ca471a6cf8af2ff",
    "avatar_builder_media_library": "34f54332aaeb9197df15e288175f5243e195030cc15ebfd32de3def14ec47cb8"
  },
  avatar: { item_card_type_count: 34, connection_references: 25122 },
  scene: {
    assets: 5643, slots: 11824, assets_by_type: { doc: 16, image: 3620, pdf: 16, video: 1991 },
    filled_slots: 5643, open_slots: 6181, required_slots: 6675,
    missing_timeline_links: 36, missing_timeline_ids: 3
  },
  projection_digests: {
    avatar_item: '39a236ba7ea1fb4ae1cec56c7d43611fb386c985a5b428fd34d9657b6573c289',
    tarot_song: '44eada3035af9a1d6d2c0a2f45089ff2b17eda52ba0de83ec49a9153372436a3'
  }
};

export function ownerCardBaseline(version = process.env.HAPA_CATALOG_BASELINE ?? '2026-12-11') {
  if (version === '2026-12-11') return structuredClone(owner);
  if (version === '2026-07-13') return structuredClone(publication);
  throw new Error('Unsupported HAPA_CATALOG_BASELINE. Choose 2026-07-13 or 2026-12-11.');
}
