// The Worker's entry: TanStack Start's default handler.
import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

const handler = createStartHandler(defaultStreamHandler);

export default { fetch: handler };
