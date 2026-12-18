import client from './client';

export function createCatalogoApi(basePath) {
  return {
    getAll: ()          => client.get(basePath),
    getOne: (id)         => client.get(`${basePath}/${encodeURIComponent(id)}`),
    create: (data)       => client.post(basePath, data),
    update: (id, data)   => client.put(`${basePath}/${encodeURIComponent(id)}`, data),
    remove: (id)         => client.delete(`${basePath}/${encodeURIComponent(id)}`),
  };
}
