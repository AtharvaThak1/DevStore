import React from "react";

const Card = ({
  w = "w-fit",
  m = "m-0",
  p = "p-6",
  flex = "flex-col",
  gap = "gap-4",
  color = "bg-surface",
  border = "border-subtle",
  className = "",
  children,
}) => {
  return (
    <div
      className={`flex ${flex} ${color} ${w} ${p} ${m} ${gap} items-start justify-center rounded-xl border ${border} ${className}`}
    >
      {children}
    </div>
  );
};

export default Card;
