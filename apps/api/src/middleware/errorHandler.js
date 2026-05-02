function notFoundHandler(request, response) {
  response.status(404).json({ error: `Route ${request.method} ${request.path} was not found.` });
}

function errorHandler(error, request, response, next) {
  const statusCode = error.statusCode || 500;
  const message = error.message || "Something went wrong.";
  if (statusCode >= 500) {
    console.error(error);
  }
  response.status(statusCode).json({ error: message });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
