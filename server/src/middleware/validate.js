export function validate(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request data',
        code: 'VALIDATION_ERROR',
        data: parsed.error.flatten()
      });
    }
    req.body = parsed.data;
    next();
  };
}
