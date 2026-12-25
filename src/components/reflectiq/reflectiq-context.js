import { createContext, useContext } from "react";

// Shared by the provider, the panel, the dedicated page and every studio.
// Keeping it in its own module means those never import each other.
export const ReflectIQContext = createContext(null);

// With nothing registered the assistant simply does nothing, so a studio that
// renders outside the provider still works instead of failing to render.
const IDLE = {
  open: false,
  setOpen: () => {},
  session: null,
  messages: [],
  chatId: null,
  newChat: () => {},
  openChat: () => Promise.resolve(false),
  send: () => {},
  busy: false,
  composing: false,
  error: "",
  insert: () => {},
  applyActions: () => {},
  compose: () => Promise.resolve(null),
  artifact: null,
  clearArtifact: () => {},
  register: () => () => {},
};

export function useReflectIQ() {
  return useContext(ReflectIQContext) || IDLE;
}