import React from "react";

export const Component = () => {
  return (
    <div
      className="relative aspect-square w-[65px]"
      role="status"
      aria-label="Loading"
    >
      <span className="absolute inset-0 rounded-[50px] shadow-[inset_0_0_0_3px] shadow-gray-800 dark:shadow-gray-100 animate-loaderAnim" />

      <span className="absolute inset-0 rounded-[50px] shadow-[inset_0_0_0_3px] shadow-gray-800 dark:shadow-gray-100 animate-loaderAnim [animation-delay:-1.25s]" />
    </div>
  );
};
