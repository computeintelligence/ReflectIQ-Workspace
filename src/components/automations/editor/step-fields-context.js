import { createContext, useContext } from "react";

// The values the step being edited can use, and what they were last time.
export const StepFieldsContext = createContext({ variables: [], sample: {} });
export const useStepFields = () => useContext(StepFieldsContext);
