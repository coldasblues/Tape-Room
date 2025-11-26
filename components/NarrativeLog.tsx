import React from 'react';

interface Props {
  text: string | undefined;
  stage: string;
}

const NarrativeLog: React.FC<Props> = ({ text, stage }) => {
  return (
    <div className="w-full bg-black p-3 sm:p-4 border-b border-gray-800">
      <div className="flex justify-between items-end mb-1 sm:mb-2 border-b border-gray-800 pb-1">
        <h3 className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-widest">Narrative Log</h3>
        <span className="text-green-800 text-[10px] sm:text-xs animate-pulse">{stage}</span>
      </div>
      <p className="text-green-400 text-lg sm:text-xl md:text-2xl leading-relaxed text-glow font-medium">
        {text || "Initialize the tape loop to begin transmission..."}
      </p>
    </div>
  );
};

export default NarrativeLog;