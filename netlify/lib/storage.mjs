export function postgresBinding(pool) {
  return {
    prepare(sql) {
      // The shared site uses fixed SQL statements with positional parameters.
      let count = 0;
      const statement = sql.replace(/\?/g, () => `$${++count}`);
      return {
        bind(...parameters) {
          if (parameters.length !== count) throw new Error('Incorrect number of query parameters.');
          const query = () => pool.query(statement, parameters);
          return {
            async first() { return (await query()).rows[0] ?? null; },
            async all() { return { results: (await query()).rows }; },
            async run() { return { success: true, meta: { changes: (await query()).rowCount } }; },
          };
        },
      };
    },
  };
}

export function photoBinding(store, production = null) {
  return {
    async get(key) {
      const read = storage => storage.getWithMetadata(key, { type: 'stream', consistency: 'strong' });
      const object = await read(store) ?? (production && await read(production));
      if (!object) return null;
      return { body: object.data, httpMetadata: { contentType: object.metadata?.contentType } };
    },
    put(key, data, { httpMetadata }) {
      return store.set(key, new Blob([data]), { metadata: { contentType: httpMetadata.contentType } });
    },
    delete(key) { return store.delete(key); },
  };
}
