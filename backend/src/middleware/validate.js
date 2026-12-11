const { ValidationError } = require('../errors');

/**
 * Validates req[source] against a Zod schema and replaces it with the parsed
 * value, so handlers only ever see clean, typed input.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(new ValidationError(details[0].message, details));
    }
    req.valid = { ...req.valid, [source]: result.data };
    return next();
  };
}

module.exports = { validate };
