import React from 'react';
import { ArrowUp, ArrowDown, Trash2, Copy, GripVertical } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { DragControls } from 'framer-motion';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface EditableBlockWrapperProps {
  id: string;
  type: string;
  isActive: boolean;
  onClick: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  dragControls?: DragControls;
  children: React.ReactNode;
}

export const EditableBlockWrapper = ({
  id,
  type,
  isActive,
  onClick,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  dragControls,
  children,
}: EditableBlockWrapperProps) => {
  return (
    <div
      className={cn(
        'group relative w-full transition-all duration-300 ease-in-out cursor-pointer',
        isActive ? 'ring-2 ring-emerald-500 rounded-xl' : 'hover:ring-1 hover:ring-white/20 rounded-xl'
      )}
      onClick={(e) => {
        e.stopPropagation();
        onClick(id);
      }}
    >
      {/* Label & Actions Toolbar */}
      <div
        className={cn(
          'absolute -top-4 left-4 z-50 flex items-center gap-1 bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 shadow-xl transition-opacity duration-200',
          isActive ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
        )}
      >
        {/* Drag Handle */}
        {dragControls && (
          <div
            onPointerDown={(e) => dragControls.start(e)}
            className="p-1 cursor-grab active:cursor-grabbing hover:bg-white/10 rounded text-zinc-400 hover:text-emerald-400 transition-colors"
            title="Arrastar para reordenar"
          >
            <GripVertical className="w-4 h-4" />
          </div>
        )}

        <span className="text-xs font-medium text-emerald-400 mr-2 uppercase tracking-wider">{type}</span>
        
        <button
          onClick={(e) => { e.stopPropagation(); onMoveUp(id); }}
          className="p-1 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-colors"
          title="Move Up"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onMoveDown(id); }}
          className="p-1 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-colors"
          title="Move Down"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDuplicate(id); }}
          className="p-1 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-colors"
          title="Duplicate"
        >
          <Copy className="w-4 h-4" />
        </button>
        <div className="w-[1px] h-4 bg-white/10 mx-1" />
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(id); }}
          className="p-1 hover:bg-red-500/20 rounded text-zinc-400 hover:text-red-400 transition-colors"
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* The Actual Component */}
      <div className={cn(
        'w-full transition-opacity duration-300',
        !isActive && 'opacity-70 group-hover:opacity-100' // Dim inactive blocks slightly
      )}>
        <div className="relative pointer-events-none">
           {children}
        </div>
      </div>
    </div>
  );
};

