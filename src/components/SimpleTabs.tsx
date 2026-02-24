'use client';

import React, { useState } from 'react';

interface Tab {
  id: string;
  label: string;
  disabled?: boolean;
}

interface SimpleTabsProps {
  tabs: Tab[];
  defaultTab?: string;
  children: React.ReactNode;
  onTabChange?: (tabId: string) => void;
}

interface TabContentProps {
  tabId: string;
  activeTab: string;
  children: React.ReactNode;
}

export const SimpleTabs: React.FC<SimpleTabsProps> = ({ 
  tabs, 
  defaultTab, 
  children, 
  onTabChange 
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id || '');

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    onTabChange?.(tabId);
  };

  return (
    <div className="w-full">
      {/* Tab Headers */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && handleTabChange(tab.id)}
              disabled={tab.disabled}
              className={`
                py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap
                ${activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : tab.disabled
                  ? 'border-transparent text-gray-400 cursor-not-allowed'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child) && child.type === TabContent) {
            return React.cloneElement(child as React.ReactElement<TabContentProps>, { activeTab });
          }
          return child;
        })}
      </div>
    </div>
  );
};

export const TabContent: React.FC<TabContentProps> = ({ tabId, activeTab, children }) => {
  if (tabId !== activeTab) return null;
  return <div>{children}</div>;
};