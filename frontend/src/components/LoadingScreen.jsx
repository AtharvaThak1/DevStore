import React from "react";
import { Component as LumaSpin } from "../components/ui/luma-spin";

const LoadingScreen = () => {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="flex flex-col items-center justify-center">
        <LumaSpin />
        <p className="mt-4 text-lg font-semibold text-gray-700 dark:text-gray-300">
          Loading
        </p>
      </div>
    </div>
  );
};

export default LoadingScreen;
