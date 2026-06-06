export const getProgramTypeColors = (type: string) => {
  switch (type) {
    case "INDIVIDUAL":
      return {
        gradient: "from-blue-600 to-blue-700",
        lightGradient: "from-blue-600 to-blue-600",
        bgColor: "bg-blue-100",
        textColor: "text-blue-600",
        borderColor: "border-blue-200",
        hoverGradient: "hover:from-blue-700 hover:to-blue-700"
      };
    case "TEAM":
      return {
        gradient: "from-green-600 to-emerald-700",
        lightGradient: "from-green-600 to-emerald-600",
        bgColor: "bg-green-100",
        textColor: "text-green-600",
        borderColor: "border-green-200",
        hoverGradient: "hover:from-green-700 hover:to-emerald-700"
      };
    case "DEPARTMENT":
      return {
        gradient: "from-purple-600 to-violet-700",
        lightGradient: "from-purple-600 to-violet-600",
        bgColor: "bg-purple-100",
        textColor: "text-purple-600",
        borderColor: "border-purple-200",
        hoverGradient: "hover:from-purple-700 hover:to-violet-700"
      };
    default:
      return {
        gradient: "from-gray-600 to-gray-700",
        lightGradient: "from-gray-600 to-gray-600",
        bgColor: "bg-gray-100",
        textColor: "text-gray-600",
        borderColor: "border-gray-200",
        hoverGradient: "hover:from-gray-700 hover:to-gray-700"
      };
  }
};
