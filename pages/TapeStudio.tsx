import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import CRTContainer from '../components/CRTContainer';
import { createTapeBlob, optimizeImageForCard } from '../utils/tapeUtils';
import { TapeFileSchema, Choice } from '../types';
import { ANIMATION_STYLES, DEFAULT_NARRATIVE_INSTRUCTION, DEFAULT_VIDEO_TEMPLATE, COVER_ART_TAGS } from '../constants';
import { smartGenerateImage } from '../services/smartGenerationService';
import { getSettings } from '../services/storageService';
import {
  GAME_REGISTRY,
  getInteractiveGames,
  getPassiveAnimations,
  GameConfig
} from '../games/registry';

const VISUAL_TAGS = [
  "Cinematic Lighting", "Depth of Field", "Slow Zoom", 
  "Handheld Camera", "VHS Glitch", "Hyper-Realistic", 
  "Studio Ghibli Style", "Noir Shadows", "Wide Angle Lens",
  "Volumetric Fog", "Stop-Motion Jitter", "8k Resolution"
];

const TapeStudio: React.FC = () => {
  const navigate = useNavigate();
  
  const [title, setTitle] = useState("UNTITLED PROJECT");
  const [author, setAuthor] = useState("ANONYMOUS");
  const [visualStyle, setVisualStyle] = useState("claymation");
  const [renderMode, setRenderMode] = useState<'video' | 'slideshow'>('video');
  const [introNarrative, setIntroNarrative] = useState("The screen flickers to life. You are standing in a dark room.");
  const [visualPrompt, setVisualPrompt] = useState("A dark room with a single flickering lightbulb, cinematic lighting");
  const [customRules, setCustomRules] = useState("");
  const [choices, setChoices] = useState<Choice[]>([
    { id: '1', text: 'Look around' },
    { id: '2', text: 'Check inventory' }
  ]);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [coverPrompt, setCoverPrompt] = useState("");
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [systemInstruction, setSystemInstruction] = useState(DEFAULT_NARRATIVE_INSTRUCTION);
  const [videoTemplate, setVideoTemplate] = useState(DEFAULT_VIDEO_TEMPLATE);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Loading Experience State
  const [loadingType, setLoadingType] = useState<'none' | 'animation' | 'minigame'>('none');
  const [selectedGameId, setSelectedGameId] = useState<string>('');
  const [gameDifficulty, setGameDifficulty] = useState<'chill' | 'normal' | 'hard'>('normal');
  const [requireCompletion, setRequireCompletion] = useState<boolean>(false);

  const addVisualTag = (tag: string) => {
    setVisualPrompt(prev => prev.trim().endsWith(',') ? `${prev.trim()} ${tag}` : `${prev.trim()}, ${tag}`);
  };

  const addCoverTag = (tag: string) => {
    setCoverPrompt(prev => prev.trim().endsWith(',') ? `${prev.trim()} ${tag}` : `${prev.trim()}, ${tag}`);
  };

  const addChoice = () => setChoices([...choices, { id: Date.now().toString(), text: '' }]);
  const updateChoice = (index: number, val: string) => {
    const newChoices = [...choices];
    newChoices[index].text = val;
    setChoices(newChoices);
  };
  const removeChoice = (index: number) => setChoices(choices.filter((_, i) => i !== index));

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setCoverImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateCover = async () => {
    // Default prompt if empty
    const finalPrompt = coverPrompt || `A retro VHS cover art for a show called "${title}". ${visualStyle} style, masterpiece, best quality.`;

    setIsGeneratingCover(true);
    try {
      // Use smart routing - automatically chooses Gemini or Fal.ai based on capabilities and preferences
      const imgUrl = await smartGenerateImage(finalPrompt);

      // If the result is already a data URL (base64), use it directly
      if (imgUrl.startsWith('data:')) {
        setCoverImage(imgUrl);
      } else {
        // Otherwise, fetch and convert to base64
        const res = await fetch(imgUrl);
        const blob = await res.blob();
        const reader = new FileReader();
        reader.onloadend = () => setCoverImage(reader.result as string);
        reader.readAsDataURL(blob);
      }

    } catch (e: any) {
      alert("Generation Failed: " + e.message);
      console.error("Cover generation error:", e);
      console.error("Full error details:", JSON.stringify(e, null, 2));
    } finally {
      setIsGeneratingCover(false);
    }
  };

  const handleExport = async () => {
    if (!coverImage) {
      alert("Please upload or generate a cover image for your tape!");
      return;
    }

    setIsExporting(true);
    try {
      // 1. Convert current base64 cover image to Blob
      const res = await fetch(coverImage);
      const rawBlob = await res.blob();

      // 2. Optimize image (Resize to 800px width, ensure PNG format for Chunk Injection)
      const optimizedBlob = await optimizeImageForCard(rawBlob, 800);

      const tapeData: TapeFileSchema = {
        meta: {
          version: "2.1",
          characterName: title,
          createdAt: new Date().toISOString(),
          visualStyle: visualStyle,
          author: author,
          gameRules: customRules || "Standard adventure rules apply.",
          systemInstruction: systemInstruction,
          videoPromptTemplate: videoTemplate,
          renderMode: renderMode,
          loadingExperience: loadingType !== 'none' ? {
            type: loadingType,
            gameId: selectedGameId || undefined,
            difficulty: loadingType === 'minigame' ? gameDifficulty : undefined,
            requireCompletion: loadingType === 'minigame' ? requireCompletion : undefined,
          } : undefined,
        },
        engineState: {
          history: [
            `SERIES CONTEXT:\nTitle: ${title}\nAuthor: ${author}\n\nGAME RULES:\n${customRules}`,
            introNarrative
          ],
          currentBeat: {
            narrative: introNarrative,
            visualPrompt: `${visualPrompt}, ${ANIMATION_STYLES[visualStyle] || ''}`,
            choices: choices
          },
          loadingStage: "NEW CARTRIDGE"
        }
      };

      const finalTape = await createTapeBlob(optimizedBlob, tapeData);
      const url = URL.createObjectURL(finalTape);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.replace(/\s+/g, '_')}_MASTER.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      console.error("Export failed:", e);
      alert("Failed to export tape: " + e.message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#050505]">
      <CRTContainer>
        <div className="h-full w-full overflow-y-auto p-3 sm:p-6 pb-8 font-mono">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b-2 border-green-900 pb-4 mb-6 gap-2">
            <div>
              <h1 className="text-2xl sm:text-4xl text-green-500 font-bold tracking-widest text-glow">TAPE STUDIO</h1>
              <p className="text-green-800 text-xs sm:text-sm uppercase">Cartridge Authoring Tool v1.0</p>
            </div>
            <button onClick={() => navigate('/')} className="text-gray-500 hover:text-green-500 uppercase tracking-wider text-xs sm:text-base">[ EXIT ]</button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-black/50 p-4 border border-green-900/50">
                <h2 className="text-green-400 mb-4 uppercase text-sm font-bold border-b border-green-900/30 pb-1">1. Cartridge Info</h2>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-green-800 uppercase block mb-1">Title</label>
                    <input value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-black border border-green-900 text-green-500 px-2 py-1 text-sm focus:border-green-400 focus:outline-none" placeholder="Title" />
                  </div>
                  <div>
                    <label className="text-xs text-green-800 uppercase block mb-1">Author</label>
                    <input value={author} onChange={e => setAuthor(e.target.value)} className="w-full bg-black border border-green-900 text-green-500 px-2 py-1 text-sm focus:border-green-400 focus:outline-none" placeholder="Author" />
                  </div>
                  <div>
                    <label className="text-xs text-green-800 uppercase block mb-1">Visual Style</label>
                    <select value={visualStyle} onChange={e => setVisualStyle(e.target.value)} className="w-full bg-black border border-green-900 text-green-500 px-2 py-1 text-sm uppercase focus:border-green-400 focus:outline-none">
                       {Object.keys(ANIMATION_STYLES).map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-green-800 uppercase block mb-1">Default Render Mode</label>
                    <select
                      value={renderMode}
                      onChange={e => setRenderMode(e.target.value as 'video' | 'slideshow')}
                      className="w-full bg-black border border-green-900 text-green-500 px-2 py-1 text-sm uppercase focus:border-green-400 focus:outline-none"
                    >
                      <option value="video">Video (Standard)</option>
                      <option value="slideshow">Slideshow (Static)</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="bg-black/50 p-4 border border-green-900/50 flex-grow">
                <h2 className="text-green-400 text-sm uppercase mb-2 font-bold border-b border-green-900/30 pb-1">2. Game Logic</h2>
                <textarea value={customRules} onChange={e => setCustomRules(e.target.value)} placeholder="// Enter System Logic... e.g. 'This is a horror game where health is scarce.'" className="w-full h-64 bg-[#0a0a0a] border border-green-900 text-green-400 px-3 py-2 font-mono text-xs resize-none focus:border-green-400 focus:outline-none" />
              </div>

              {/* Advanced Prompt Engineering */}
              <div className="bg-black/50 border border-green-900/50">
                <button onClick={() => setShowAdvanced(!showAdvanced)} className="w-full p-4 flex justify-between items-center text-green-400 hover:bg-green-900/20 transition-colors">
                  <span className="text-sm uppercase font-bold">3. Prompt Engineer Mode</span>
                  <span>{showAdvanced ? '▼' : '▶'}</span>
                </button>

                {showAdvanced && (
                  <div className="p-4 pt-0 border-t border-green-900/30 space-y-4">
                    <div>
                      <label className="text-[10px] text-green-800 uppercase block mb-1">Narrative Persona (System Prompt)</label>
                      <textarea
                        value={systemInstruction}
                        onChange={e => setSystemInstruction(e.target.value)}
                        className="w-full h-32 bg-[#050505] border border-green-900/50 text-green-600 px-2 py-1 font-mono text-[10px] resize-none focus:outline-none focus:border-green-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-green-800 uppercase block mb-1">Video Generation Template</label>
                      <textarea
                        value={videoTemplate}
                        onChange={e => setVideoTemplate(e.target.value)}
                        className="w-full h-24 bg-[#050505] border border-green-900/50 text-green-600 px-2 py-1 font-mono text-[10px] resize-none focus:outline-none focus:border-green-400"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Loading Experience */}
              <div className="bg-black/50 p-4 border border-green-900/50">
                <h2 className="text-green-400 text-sm uppercase mb-4 font-bold border-b border-green-900/30 pb-1">
                  4. Loading Experience
                </h2>
                <p className="text-green-800 text-xs mb-4">
                  What happens while the next video generates? (30-90 seconds)
                </p>

                {/* Type Selection */}
                <div className="space-y-2 mb-4">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="radio"
                      name="loadingType"
                      value="none"
                      checked={loadingType === 'none'}
                      onChange={() => setLoadingType('none')}
                      className="accent-green-500"
                    />
                    <span className="text-green-500 group-hover:text-green-400">
                      Static Screen (Default)
                    </span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="radio"
                      name="loadingType"
                      value="animation"
                      checked={loadingType === 'animation'}
                      onChange={() => setLoadingType('animation')}
                      className="accent-green-500"
                    />
                    <span className="text-green-500 group-hover:text-green-400">
                      Passive Animation (Auto-plays)
                    </span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="radio"
                      name="loadingType"
                      value="minigame"
                      checked={loadingType === 'minigame'}
                      onChange={() => setLoadingType('minigame')}
                      className="accent-green-500"
                    />
                    <span className="text-green-500 group-hover:text-green-400">
                      Mini-Game (Interactive)
                    </span>
                  </label>
                </div>

                {/* Game/Animation Selector - Only show if not 'none' */}
                {loadingType !== 'none' && (
                  <div className="space-y-4 pt-4 border-t border-green-900/30">
                    {/* Dropdown for game selection */}
                    <div>
                      <label className="text-[10px] text-green-800 uppercase block mb-1">
                        {loadingType === 'minigame' ? 'Select Game' : 'Select Animation'}
                      </label>
                      <select
                        value={selectedGameId}
                        onChange={(e) => setSelectedGameId(e.target.value)}
                        className="w-full bg-black border border-green-900 text-green-500 px-2 py-2 text-sm focus:outline-none focus:border-green-400"
                      >
                        <option value="">-- Choose --</option>
                        {loadingType === 'minigame' && getInteractiveGames().map(game => (
                          <option key={game.id} value={game.id}>
                            {game.icon} {game.name} - {game.description}
                          </option>
                        ))}
                        {loadingType === 'animation' && getPassiveAnimations().map(game => (
                          <option key={game.id} value={game.id}>
                            {game.icon} {game.name} - {game.description}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Difficulty - Only for minigames */}
                    {loadingType === 'minigame' && selectedGameId && (
                      <div>
                        <label className="text-[10px] text-green-800 uppercase block mb-1">
                          Difficulty
                        </label>
                        <div className="flex gap-4">
                          {(['chill', 'normal', 'hard'] as const).map(level => (
                            <label key={level} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name="difficulty"
                                value={level}
                                checked={gameDifficulty === level}
                                onChange={() => setGameDifficulty(level)}
                                className="accent-green-500"
                              />
                              <span className={`text-sm uppercase ${
                                gameDifficulty === level ? 'text-green-400' : 'text-green-700'
                              }`}>
                                {level}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Require Completion Toggle - Only for minigames */}
                    {loadingType === 'minigame' && selectedGameId && (
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requireCompletion}
                          onChange={(e) => setRequireCompletion(e.target.checked)}
                          className="accent-green-500 w-4 h-4"
                        />
                        <div>
                          <span className="text-green-500 text-sm">
                            Require completion to continue
                          </span>
                          <p className="text-green-900 text-xs">
                            Player must finish the game before seeing the next video
                          </p>
                        </div>
                      </label>
                    )}

                    {/* Preview of selected game */}
                    {selectedGameId && GAME_REGISTRY[selectedGameId] && (
                      <div className="bg-green-950/30 border border-green-900/50 p-3 mt-4">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-2xl">{GAME_REGISTRY[selectedGameId].icon}</span>
                          <div>
                            <p className="text-green-400 font-bold text-sm">
                              {GAME_REGISTRY[selectedGameId].name}
                            </p>
                            <p className="text-green-700 text-xs">
                              {GAME_REGISTRY[selectedGameId].description}
                            </p>
                          </div>
                        </div>
                        <p className="text-green-900 text-[10px]">
                          Themes: {GAME_REGISTRY[selectedGameId].themes.join(', ')}
                        </p>
                        {!GAME_REGISTRY[selectedGameId].component && (
                          <p className="text-yellow-600 text-[10px] mt-1">
                            Coming Soon - Not yet implemented
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-black/50 p-4 border border-green-900/50">
                <h2 className="text-green-400 mb-4 uppercase text-sm font-bold border-b border-green-900/30 pb-1">5. The Hook</h2>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-green-800 uppercase block mb-1">Intro Narrative</label>
                    <textarea value={introNarrative} onChange={e => setIntroNarrative(e.target.value)} className="w-full h-16 bg-black border border-green-900 text-green-500 px-3 py-2 text-sm resize-none focus:border-green-400 focus:outline-none" />
                  </div>
                  <div>
                    <label className="text-xs text-green-800 uppercase block mb-1">Opening Scene Visuals</label>
                    <textarea value={visualPrompt} onChange={e => setVisualPrompt(e.target.value)} className="w-full h-24 bg-black border border-green-900 text-green-500 px-3 py-2 mb-2 text-sm resize-none focus:border-green-400 focus:outline-none" />
                    <div className="flex flex-wrap gap-2">{VISUAL_TAGS.map(tag => <button key={tag} onClick={() => addVisualTag(tag)} className="text-[10px] border border-green-900/50 text-gray-400 px-2 py-1 bg-black hover:text-green-400 hover:border-green-400 transition-colors">+ {tag}</button>)}</div>
                  </div>
                </div>
              </div>
              <div className="bg-black/50 p-4 border border-green-900/50">
                <div className="flex justify-between mb-2 border-b border-green-900/30 pb-1">
                  <h2 className="text-green-400 text-sm uppercase font-bold">6. Choices</h2>
                  <button onClick={addChoice} className="text-[10px] bg-green-900 text-black px-2 py-1 font-bold hover:bg-green-600">+ ADD CHOICE</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {choices.map((c, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <span className="text-green-800 text-xs">{i + 1}.</span>
                      <input value={c.text} onChange={e => updateChoice(i, e.target.value)} className="bg-transparent border-b border-green-900 text-green-500 w-full text-sm py-1 focus:border-green-400 focus:outline-none" placeholder="Choice text..." />
                      <button onClick={() => removeChoice(i)} className="text-red-900 hover:text-red-500 text-xs px-2">X</button>
                    </div>
                  ))}
                </div>
              </div>
              {/* 6. Cover Art Studio */}
              <div className="bg-black/50 p-4 border border-green-900/50">
                <h2 className="text-green-400 mb-4 uppercase text-sm font-bold border-b border-green-900/30 pb-1">7. Cover Art Studio</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-4">
                    {/* Option A: Generation */}
                    <div className="bg-green-900/5 p-4 border border-green-900/20">
                      <label className="text-[10px] text-green-600 uppercase font-bold mb-2 block">Option A: AI Generation (Fal.ai)</label>
                      <textarea
                        value={coverPrompt}
                        onChange={e => setCoverPrompt(e.target.value)}
                        placeholder={`Describe cover art...`}
                        className="w-full h-16 bg-[#0a0a0a] border border-green-900 text-green-500 px-3 py-2 text-xs resize-none focus:outline-none focus:border-green-400 mb-2"
                      />

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1.5 mb-2 h-16 overflow-y-auto">
                        {COVER_ART_TAGS.map(tag => (
                          <button
                            key={tag}
                            onClick={() => addCoverTag(tag)}
                            className="text-[9px] border border-green-900/50 text-gray-500 px-2 py-1 bg-black hover:text-green-400 hover:border-green-400 transition-colors uppercase"
                          >
                            + {tag}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={handleGenerateCover}
                        disabled={isGeneratingCover}
                        className="w-full py-2 bg-green-900/20 border border-green-500/20 text-green-400 text-xs uppercase tracking-widest hover:bg-green-900/50 hover:border-green-500/50 disabled:opacity-50 transition-all"
                      >
                        {isGeneratingCover ? "Generating..." : "Generate Image"}
                      </button>
                    </div>

                    {/* Option B: Upload */}
                    <div className="bg-gray-900/10 p-4 border border-gray-800/50">
                      <label className="text-[10px] text-gray-500 uppercase font-bold mb-2 block">Option B: Upload Manual Art</label>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-2 bg-black border border-gray-700 text-gray-400 text-xs uppercase tracking-widest hover:border-gray-500 hover:text-gray-300 transition-all"
                      >
                        Upload PNG/JPG
                      </button>
                      <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/png,image/jpeg" />
                    </div>
                  </div>

                  {/* Preview Area */}
                  <div className="flex flex-col h-full">
                    <div className="flex-grow bg-black border border-green-900 flex items-center justify-center relative overflow-hidden group min-h-[300px]">
                      {coverImage ? (
                        <>
                          <img src={coverImage} className="w-full h-full object-cover" alt="Cover Preview" />
                          <div className="absolute top-0 right-0 bg-green-500 text-black text-[10px] font-bold px-2 py-1">
                            PREVIEW
                          </div>
                        </>
                      ) : (
                        <div className="text-center text-gray-600 p-4">
                          <span className="text-4xl block mb-2 opacity-30">📷</span>
                          <span className="text-xs uppercase tracking-widest">NO COVER ART</span>
                          <p className="text-[10px] mt-2 opacity-50">Generate or Upload to see preview</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 7. FINAL FOOTER SUBMIT */}
          <div className="mt-6 pt-4 sm:mt-8 sm:pt-6 border-t border-green-900/30 flex flex-col items-center">
            <div className="w-full max-w-full sm:max-w-2xl">
              <button
                disabled={!coverImage || isExporting}
                onClick={handleExport}
                className={`
                  w-full py-5 text-xl font-bold tracking-[0.2em] uppercase transition-all duration-300 clip-path-polygon
                  ${!coverImage
                    ? 'bg-gray-900/50 text-gray-600 border border-gray-800 cursor-not-allowed'
                    : 'bg-green-600 text-black hover:bg-green-500 border-2 border-green-400 shadow-[0_0_25px_rgba(0,255,0,0.4)] animate-pulse'
                  }
                `}
                style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
              >
                {isExporting ? (
                  <div className="flex items-center justify-center gap-3">
                    <span className="w-4 h-4 border-2 border-t-transparent border-black rounded-full animate-spin"></span>
                    COMPILING CARTRIDGE...
                  </div>
                ) : (
                  !coverImage ? "ACTION REQUIRED: ADD COVER ART TO FINISH" : "CREATE MASTER TAPE"
                )}
              </button>
              <p className="text-center text-[10px] text-gray-600 mt-2 uppercase tracking-wider">
                Compiles all metadata, logic, and visuals into a single standalone PNG file.
              </p>
            </div>
          </div>

        </div>
      </CRTContainer>
    </div>
  );
};

export default TapeStudio;