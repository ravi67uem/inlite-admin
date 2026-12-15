
import * as migration_20261215_070201_normalize_legacy_content_formats from './20261215_070201_normalize_legacy_content_formats'

export const migrations = [
  {
    up: migration_20261215_070201_normalize_legacy_content_formats.up,
    down: migration_20261215_070201_normalize_legacy_content_formats.down,
    name: '20261215_070201_normalize_legacy_content_formats',
  },
];
