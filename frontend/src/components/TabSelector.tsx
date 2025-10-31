interface Tab {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface TabSelectorProps {
  tabs: Array<Tab>;
  activeTab: string;
  onChange: (tabId: string) => void;
}

export default function TabSelector({ tabs, activeTab, onChange }: TabSelectorProps) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-2 mb-6">
      <div className="flex gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-lime-500 to-lime-600 text-white shadow-lg'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}

