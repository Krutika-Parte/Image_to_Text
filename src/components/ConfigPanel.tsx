import { Settings, Languages, Image as ImageIcon, X } from 'lucide-react';
import { useState } from 'react';
import { OCRConfig, SUPPORTED_LANGUAGES } from '../lib/ocr';

interface ConfigPanelProps {
  config: OCRConfig;
  onChange: (config: OCRConfig) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function ConfigPanel({ config, onChange, isOpen, onClose }: ConfigPanelProps) {
  const [localConfig, setLocalConfig] = useState<OCRConfig>(config);

  const handleLanguageToggle = (langCode: string) => {
    const newLanguages = localConfig.languages.includes(langCode)
      ? localConfig.languages.filter(l => l !== langCode)
      : [...localConfig.languages, langCode];

    if (newLanguages.length === 0) return;

    setLocalConfig({ ...localConfig, languages: newLanguages });
  };

  const handleApply = () => {
    onChange(localConfig);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-violet-600 to-cyan-600 rounded-lg">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">OCR Configuration</h2>
              <p className="text-sm text-slate-400">Customize recognition settings</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Languages className="w-5 h-5 text-cyan-400" />
              <h3 className="text-lg font-medium text-white">Languages</h3>
            </div>
            <p className="text-sm text-slate-400 mb-4">Select one or more languages for recognition</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageToggle(lang.code)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    localConfig.languages.includes(lang.code)
                      ? 'bg-gradient-to-r from-violet-600 to-cyan-600 text-white shadow-lg'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {lang.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <ImageIcon className="w-5 h-5 text-cyan-400" />
              <h3 className="text-lg font-medium text-white">Image Preprocessing</h3>
            </div>
            <p className="text-sm text-slate-400 mb-4">Enhance image quality before recognition</p>
            <div className="space-y-3">
              <label className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg cursor-pointer hover:bg-slate-800 transition-all">
                <div>
                  <div className="text-sm font-medium text-slate-200">Enable Preprocessing</div>
                  <div className="text-xs text-slate-400">Apply all preprocessing techniques</div>
                </div>
                <input
                  type="checkbox"
                  checked={localConfig.preprocessImage}
                  onChange={(e) =>
                    setLocalConfig({ ...localConfig, preprocessImage: e.target.checked })
                  }
                  className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-cyan-600 focus:ring-cyan-500"
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg cursor-pointer hover:bg-slate-800 transition-all">
                <div>
                  <div className="text-sm font-medium text-slate-200">Enhance Contrast</div>
                  <div className="text-xs text-slate-400">Improve text visibility</div>
                </div>
                <input
                  type="checkbox"
                  checked={localConfig.enhanceContrast}
                  onChange={(e) =>
                    setLocalConfig({ ...localConfig, enhanceContrast: e.target.checked })
                  }
                  className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-cyan-600 focus:ring-cyan-500"
                  disabled={!localConfig.preprocessImage}
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg cursor-pointer hover:bg-slate-800 transition-all">
                <div>
                  <div className="text-sm font-medium text-slate-200">Remove Noise</div>
                  <div className="text-xs text-slate-400">Clean up image artifacts</div>
                </div>
                <input
                  type="checkbox"
                  checked={localConfig.removeNoise}
                  onChange={(e) =>
                    setLocalConfig({ ...localConfig, removeNoise: e.target.checked })
                  }
                  className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-cyan-600 focus:ring-cyan-500"
                  disabled={!localConfig.preprocessImage}
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg cursor-pointer hover:bg-slate-800 transition-all">
                <div>
                  <div className="text-sm font-medium text-slate-200">Deskew Image</div>
                  <div className="text-xs text-slate-400">Straighten rotated text</div>
                </div>
                <input
                  type="checkbox"
                  checked={localConfig.deskew}
                  onChange={(e) => setLocalConfig({ ...localConfig, deskew: e.target.checked })}
                  className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-cyan-600 focus:ring-cyan-500"
                  disabled={!localConfig.preprocessImage}
                />
              </label>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <Settings className="w-5 h-5 text-cyan-400" />
              <h3 className="text-lg font-medium text-white">Recognition Mode</h3>
            </div>
            <p className="text-sm text-slate-400 mb-4">Page segmentation mode</p>
            <select
              value={localConfig.psm}
              onChange={(e) => setLocalConfig({ ...localConfig, psm: Number(e.target.value) })}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
            >
              <option value={0}>Orientation and script detection only</option>
              <option value={1}>Automatic page segmentation with OSD</option>
              <option value={3}>Fully automatic page segmentation (Default)</option>
              <option value={4}>Single column of text of variable sizes</option>
              <option value={6}>Assume a single uniform block of text</option>
              <option value={7}>Treat the image as a single text line</option>
              <option value={8}>Treat the image as a single word</option>
              <option value={11}>Sparse text - find as much text as possible</option>
            </select>
          </div>

          <div>
            <h3 className="text-lg font-medium text-white mb-3">OCR Engine Mode</h3>
            <p className="text-sm text-slate-400 mb-4">Choose between legacy and LSTM neural network</p>
            <select
              value={localConfig.oem}
              onChange={(e) => setLocalConfig({ ...localConfig, oem: Number(e.target.value) })}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-slate-200 text-sm focus:outline-none focus:border-cyan-500"
            >
              <option value={0}>Legacy engine only</option>
              <option value={1}>Neural nets LSTM engine only (Default)</option>
              <option value={2}>Legacy + LSTM engines</option>
              <option value={3}>Default, based on what is available</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-700">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-800 border border-slate-600 rounded-xl text-slate-300 text-sm font-medium hover:bg-slate-700 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-6 py-2.5 bg-gradient-to-r from-violet-600 to-cyan-600 rounded-xl text-white text-sm font-medium hover:shadow-lg transition-all"
          >
            Apply Settings
          </button>
        </div>
      </div>
    </div>
  );
}
