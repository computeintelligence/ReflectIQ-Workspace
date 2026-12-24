import { createStart } from "@tanstack/react-start";
import { authMiddleware, requestMiddleware } from "@/lib/auth-middleware";

// Every server function and server route gets `context.getBackend()`, acting as the visitor.
export const startInstance = createStart(() => ({
  requestMiddleware: [requestMiddleware],
  functionMiddleware: [authMiddleware],
}));
