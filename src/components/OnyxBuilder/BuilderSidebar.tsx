import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, ChevronDown, ChevronRight, Settings2, LayoutTemplate } from 'lucide-react';
import type { BlockData } from 'onyx-ui-components';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface BuilderSidebarProps {
  selectedBlock: BlockData | null;
  onUpdateBlock: (id: string, newProps: any) => void;
  onClose: () => void;
}

// Recursive Field Renderer
const FieldEditor = ({
  propKey,
  value,
  onChange,
  level = 0
}: {
  propKey: string;
  value: any;
  onChange: (newVal: any) => void;
  level?: number;
}) => {
  const valueType = typeof value;

  // STRING
  if (valueType === 'string') {
    const isImage = value.startsWith('http') || propKey.toLowerCase().includes('image') || propKey.toLowerCase().includes('avatar');
    
    return (
      <div className={cn("flex flex-col gap-1.5 mb-4", level > 0 && "mb-3")}>
        <label className="text-xs font-medium text-zinc-400 capitalize">{propKey}</label>
        {isImage ? (
          <div className="flex flex-col gap-2">
            {value && <img src={value} alt="Preview" className="w-full h-24 object-cover rounded-lg border border-white/10" />}
            <input
              type="text"
              value={value}
              placeholder="https://..."
              onChange={(e) => onChange(e.target.value)}
              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
            />
          </div>
        ) : (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all resize-y min-h-[40px]"
          />
        )}
      </div>
    );
  }

  // BOOLEAN
  if (valueType === 'boolean') {
    return (
      <div className={cn("flex items-center justify-between mb-4", level > 0 && "mb-3")}>
        <label className="text-xs font-medium text-zinc-400 capitalize">{propKey}</label>
        <button
          onClick={() => onChange(!value)}
          className={`w-10 h-6 rounded-full p-1 transition-colors ${
            value ? 'bg-emerald-500' : 'bg-zinc-800'
          }`}
        >
          <div
            className={`w-4 h-4 bg-white rounded-full transition-transform ${
              value ? 'translate-x-4' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    );
  }

  // NUMBER
  if (valueType === 'number') {
    return (
      <div className={cn("flex flex-col gap-1.5 mb-4", level > 0 && "mb-3")}>
        <label className="text-xs font-medium text-zinc-400 capitalize">{propKey}</label>
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
        />
      </div>
    );
  }

  // ARRAY
  if (Array.isArray(value)) {
    return (
      <ArrayEditor
        propKey={propKey}
        items={value}
        onChange={onChange}
        level={level}
      />
    );
  }

  // OBJECT (Nested properties)
  if (valueType === 'object' && value !== null) {
    return (
      <div className={cn("mb-4 p-3 bg-zinc-900/50 rounded-lg border border-white/5", level > 0 && "mb-3")}>
        <label className="text-xs font-semibold text-emerald-400 capitalize mb-3 block">{propKey}</label>
        {Object.entries(value).map(([k, v]) => (
          <FieldEditor
            key={k}
            propKey={k}
            value={v}
            onChange={(newVal) => onChange({ ...value, [k]: newVal })}
            level={level + 1}
          />
        ))}
      </div>
    );
  }

  return null;
};

// Specialized Editor for Arrays (Lists)
const ArrayEditor = ({ propKey, items, onChange, level }: { propKey: string; items: any[]; onChange: (val: any) => void, level: number }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const handleAddItem = () => {
    // Clone the structure of the first item, or create empty object
    let newItem = {};
    if (items.length > 0) {
      const template = items[0];
      if (typeof template === 'object') {
        newItem = Object.keys(template).reduce((acc, key) => {
          acc[key] = typeof template[key] === 'string' ? '' : typeof template[key] === 'number' ? 0 : typeof template[key] === 'boolean' ? false : null;
          // Generate new ID if needed
          if (key === 'id') acc[key] = Math.random().toString(36).substr(2, 9);
          return acc;
        }, {} as any);
      } else {
        newItem = typeof template === 'string' ? '' : 0;
      }
    }
    onChange([...items, newItem]);
    setExpandedIndex(items.length); // Auto-expand new item
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...items];
    newItems.splice(index, 1);
    onChange(newItems);
    if (expandedIndex === index) setExpandedIndex(null);
  };

  const handleUpdateItem = (index: number, newVal: any) => {
    const newItems = [...items];
    newItems[index] = newVal;
    onChange(newItems);
  };

  return (
    <div className={cn("mb-4", level > 0 && "mb-3")}>
      <label className="text-xs font-semibold text-emerald-400 capitalize mb-2 block">{propKey}</label>
      
      <div className="flex flex-col gap-2">
        {items.map((item, index) => {
          const isExpanded = expandedIndex === index;
          // Try to find a good label for the item
          const itemLabel = typeof item === 'object' 
            ? (item.title || item.name || item.text || `Item ${index + 1}`) 
            : item.toString();

          return (
            <div key={index} className="bg-zinc-900 border border-white/5 rounded-lg overflow-hidden transition-colors hover:border-white/10">
              <div 
                className="flex items-center justify-between p-2 cursor-pointer bg-zinc-900"
                onClick={() => setExpandedIndex(isExpanded ? null : index)}
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />}
                  <span className="text-xs text-zinc-300 truncate">{itemLabel}</span>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleRemoveItem(index); }}
                  className="p-1 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {isExpanded && (
                <div className="p-3 bg-zinc-950/50 border-t border-white/5">
                  {typeof item === 'object' ? (
                    Object.entries(item).map(([k, v]) => (
                      <FieldEditor
                        key={k}
                        propKey={k}
                        value={v}
                        onChange={(newVal) => handleUpdateItem(index, { ...item, [k]: newVal })}
                        level={level + 1}
                      />
                    ))
                  ) : (
                    <FieldEditor
                      propKey={`Value`}
                      value={item}
                      onChange={(newVal) => handleUpdateItem(index, newVal)}
                      level={level + 1}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
        
        <button
          onClick={handleAddItem}
          className="flex items-center justify-center gap-2 w-full p-2 mt-1 border border-dashed border-white/20 rounded-lg text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/50 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Item
        </button>
      </div>
    </div>
  );
};


export const BuilderSidebar = ({ selectedBlock, onUpdateBlock, onClose }: BuilderSidebarProps) => {
  const [localProps, setLocalProps] = useState<any>({});
  const [activeTab, setActiveTab] = useState<'content' | 'design'>('content');

  useEffect(() => {
    if (selectedBlock) {
      setLocalProps(selectedBlock.props || {});
    }
  }, [selectedBlock]);

  if (!selectedBlock) {
    return (
      <div className="w-[340px] h-full bg-zinc-950 border-l border-white/10 p-6 flex flex-col items-center justify-center text-zinc-500">
        <LayoutTemplate className="w-12 h-12 mb-4 opacity-20" />
        <p className="text-sm text-center">Select a block on the canvas to edit.</p>
      </div>
    );
  }

  const handlePropChange = (key: string, value: any) => {
    const updatedProps = { ...localProps, [key]: value };
    setLocalProps(updatedProps);
    onUpdateBlock(selectedBlock.id, updatedProps);
  };

  return (
    <div className="w-[340px] h-full bg-zinc-950 border-l border-white/10 flex flex-col">
      {/* Header */}
      <div className="flex flex-col border-b border-white/10">
        <div className="flex items-center justify-between p-4 pb-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Editor</h3>
            <p className="text-xs text-emerald-400">{selectedBlock.type}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-md text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex px-4 gap-4 mt-2">
          <button
            onClick={() => setActiveTab('content')}
            className={cn(
              "text-xs font-medium pb-2 border-b-2 transition-colors",
              activeTab === 'content' ? "border-emerald-500 text-emerald-400" : "border-transparent text-zinc-500 hover:text-zinc-300"
            )}
          >
            Conteúdo
          </button>
          <button
            onClick={() => setActiveTab('design')}
            className={cn(
              "text-xs font-medium pb-2 border-b-2 transition-colors flex items-center gap-1.5",
              activeTab === 'design' ? "border-emerald-500 text-emerald-400" : "border-transparent text-zinc-500 hover:text-zinc-300"
            )}
          >
            Estilo <Settings2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {activeTab === 'content' ? (
          <div className="animate-in fade-in slide-in-from-right-4 duration-300">
            {Object.entries(localProps).map(([key, value]) => {
              // Ignore standard classNames from content tab, they go to design tab or are hidden
              if (key === 'className') return null;
              
              return (
                <FieldEditor
                  key={key}
                  propKey={key}
                  value={value}
                  onChange={(val) => handlePropChange(key, val)}
                />
              );
            })}
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-left-4 duration-300 flex flex-col gap-6">
            <div className="p-4 bg-zinc-900/50 rounded-xl border border-white/5 text-center">
               <Settings2 className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
               <h4 className="text-sm font-medium text-white mb-1">Controles de Estilo</h4>
               <p className="text-xs text-zinc-500">
                 Os ajustes visuais globais (Cores, Espaçamentos) para este bloco específico podem ser customizados aqui (Feature em desenvolvimento).
               </p>
            </div>
            
            {/* Example Design Control */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-zinc-400">Classes Adicionais (Tailwind)</label>
              <input
                type="text"
                value={localProps.className || ''}
                placeholder="Ex: bg-red-500 pt-20"
                onChange={(e) => handlePropChange('className', e.target.value)}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
              />
              <p className="text-[10px] text-zinc-500">Adicione classes utilitárias para sobrescrever o estilo padrão.</p>
            </div>
          </div>
        )}
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.2); }
      `}</style>
    </div>
  );
};
