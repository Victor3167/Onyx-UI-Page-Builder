export interface FieldMappingRule {
  targetKey: string;
  sourcePath: string;
}

export interface CollectionLoaderConfig {
  sourceType: 'collection';
  collectionId: string;
  limit: number;
  statusFilter: 'published' | 'all';
  itemFieldPath?: string;
  fieldMappings?: FieldMappingRule[];
}

export interface RestApiLoaderConfig {
  sourceType: 'rest-api';
  endpointUrl: string;
  apiConnectionId?: string;
  relativePath?: string;
  method: 'GET';
  responsePath?: string;
  limit?: number;
  fieldMappings?: FieldMappingRule[];
  cacheTtlSeconds?: number;
}

export type PropLoaderBinding = CollectionLoaderConfig | RestApiLoaderConfig;

export interface RestLoaderCacheEntry {
  status: 'loading' | 'success' | 'error';
  data?: unknown;
  error?: string;
  fetchedAt: number;
}
