import { createContext, useContext } from "react";

// What any page can ask of the frame around it: open the workspace search or
// the list of earlier chats.
export const ShellContext = createContext({ openSearch: () => {}, openRecent: () => {} });

export const useShell = () => useContext(ShellContext);
