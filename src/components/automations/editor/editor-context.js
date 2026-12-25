import { createContext, useContext } from "react";

// What the canvas and the settings panel share: the workflow, what is wrong with
// it, the run being shown and the few things that change it.
export const EditorContext = createContext(null);
export const useEditor = () => useContext(EditorContext);
