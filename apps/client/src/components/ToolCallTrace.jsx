import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Wrench } from 'lucide-react';

export default function ToolCallTrace({ calls = [] }) {
  const [expanded, setExpanded] = useState({});

  if (!calls.length) return null;

  return (
    <div className="mt-2 space-y-1.5">
      {calls.map(tc => (
        <div key={tc.id} className="bg-gray-800/60 rounded-lg border border-gray-700/50 overflow-hidden">
          <button
            onClick={() => setExpanded(p => ({ ...p, [tc.id]: !p[tc.id] }))}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-gray-700/40 transition-colors"
          >
            <Wrench size={12} className="text-brand-400 shrink-0" />
            <span className="font-mono font-semibold text-brand-300">{tc.name}</span>
            <span className={`ml-auto text-xs px-1.5 py-0.5 rounded-full ${
              tc.status === 'done' ? 'bg-green-900 text-green-300'
              : tc.status === 'error' ? 'bg-red-900 text-red-300'
              : 'bg-yellow-900 text-yellow-300'
            }`}>{tc.status}</span>
            {expanded[tc.id] ? <ChevronDown size={12} className="text-gray-500" /> : <ChevronRight size={12} className="text-gray-500" />}
          </button>
          {expanded[tc.id] && (
            <div className="px-3 pb-3 space-y-2">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Input</p>
                <pre className="text-xs text-gray-300 bg-gray-900 rounded p-2 overflow-x-auto">{JSON.stringify(tc.args, null, 2)}</pre>
              </div>
              {tc.result && (
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Result</p>
                  <pre className="text-xs text-gray-300 bg-gray-900 rounded p-2 overflow-x-auto whitespace-pre-wrap">{tc.result}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
