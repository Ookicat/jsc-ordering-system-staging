"use client";

import React from "react";
import { useState } from "react";

type TabType = "food" | "drinks" | "services";

interface HeaderProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export default function Header({ activeTab, onTabChange }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-white border-b shadow-sm">
      <div className="text-center py-4 border-b">
        <h1 className="text-xl font-semibold text-maid-cafe-primary">JSC Ordering System</h1>
      </div>
      <nav className="flex">
        <button
          onClick={() => onTabChange("food")}
          className={`flex-1 py-3 text-center transition-colors ${
            activeTab === "food"
              ? "bg-maid-cafe-bg-light text-maid-cafe-primary border-b-2 border-maid-cafe-primary font-medium"
              : "bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          Đồ ăn
        </button>
        <button
          onClick={() => onTabChange("drinks")}
          className={`flex-1 py-3 text-center transition-colors ${
            activeTab === "drinks"
              ? "bg-maid-cafe-bg-light text-maid-cafe-primary border-b-2 border-maid-cafe-primary font-medium"
              : "bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          Đồ uống
        </button>
        <button
          onClick={() => onTabChange("services")}
          className={`flex-1 py-3 text-center transition-colors ${
            activeTab === "services"
              ? "bg-maid-cafe-bg-light text-maid-cafe-primary border-b-2 border-maid-cafe-primary font-medium"
              : "bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          Dịch vụ
        </button>
      </nav>
    </header>
  );
}