import type React from "react";
import { translateUiText } from "./translations";

export const translateChildren = (
  children: React.ReactNode,
  language: string,
): React.ReactNode => {
  if (typeof children === "string") {
    return translateUiText(language, children);
  }
  if (Array.isArray(children)) {
    return children.map((child) => translateChildren(child, language));
  }
  return children;
};
