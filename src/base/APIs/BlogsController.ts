import { BaseURL } from '../config/BaseURL';


export const BlogsController = {
  /** GET  - published posts (public blog page) */
  active: `${BaseURL}/Blogs/getAllActive`,
  /** GET  - all posts (management) | POST - create (CreatePageDTO) */
  list: `${BaseURL}/Blogs/GetAll`,
  create: `${BaseURL}/Blogs/CreateNew`,
  /** GET  - one post, by slug or id */
  get: (idOrSlug: string | number) => `${BaseURL}/Blogs/GetByID/${encodeURIComponent(String(idOrSlug))}`,
  /** PUT (UpdateBlogDTO) / DELETE */
  update: (id: number) => `${BaseURL}/Blogs/UpdateRec/${id}`,
  delete: (id: number) => `${BaseURL}/Blogs/DeleteRec/${id}`,
};
