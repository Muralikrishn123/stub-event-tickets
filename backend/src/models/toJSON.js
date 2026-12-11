/**
 * Shared JSON shape for all models: expose `id` instead of `_id`, drop `__v`,
 * and let each model hide extra private fields (like passwordHash).
 */
function cleanJSON(hidden = []) {
  return {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      for (const field of hidden) delete ret[field];
      return ret;
    },
  };
}

module.exports = { cleanJSON };
