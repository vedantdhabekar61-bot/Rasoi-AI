import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  Plus, 
  X, 
  ChefHat, 
  Utensils, 
  ArrowRight, 
  Share2, 
  Wallet, 
  CheckCircle2, 
  Loader2,
  Image as ImageIcon
} from 'lucide-react';
import { getDishSuggestions, getFullRecipe } from './lib/gemini';
import { SuggestionResponse, Recipe } from './types';

const INITIAL_FREE_USES = 3;

export default function App() {
  const [usageCount, setUsageCount] = useState<number>(0);
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [showUPI, setShowUPI] = useState(false);
  const [view, setView] = useState<'home' | 'suggestions' | 'recipe'>('home');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const storedCount = localStorage.getItem('usageCount');
    if (storedCount) setUsageCount(parseInt(storedCount));
    
    const storedPaid = localStorage.getItem('isPaid');
    if (storedPaid === 'true') setIsPaid(true);
  }, []);

  const incrementUsage = () => {
    const newCount = usageCount + 1;
    setUsageCount(newCount);
    localStorage.setItem('usageCount', newCount.toString());
  };

  const handleAddIngredient = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (inputValue.trim() && !ingredients.includes(inputValue.trim())) {
      setIngredients([...ingredients, inputValue.trim()]);
      setInputValue('');
    }
  };

  const removeIngredient = (ing: string) => {
    setIngredients(ingredients.filter(i => i !== ing));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (usageCount >= INITIAL_FREE_USES && !isPaid) {
      setShowPaywall(true);
      return;
    }

    setLoading(true);
    try {
      const res = await getDishSuggestions(ingredients, image || undefined);
      setSuggestions(res);
      setView('suggestions');
      incrementUsage();
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Phir se try karein!");
    } finally {
      setLoading(false);
    }
  };

  const handleViewRecipe = async (dishName: string) => {
    setLoading(true);
    try {
      const recipe = await getFullRecipe(dishName);
      setSelectedRecipe(recipe);
      setView('recipe');
    } catch (error) {
      console.error(error);
      alert("Recipe load nahi ho payi. Try again!");
    } finally {
      setLoading(false);
    }
  };

  const handleShare = () => {
    const text = encodeURIComponent("Hey! Check out this Rasoi Assistant app. It tells you what to cook from what you have at home! Try it here: " + window.location.href);
    window.open(`https://wa.me/?text=${text}`, '_blank');
    // Simulate reward for sharing
    setIsPaid(true);
    localStorage.setItem('isPaid', 'true');
    setShowPaywall(false);
  };

  const handlePayment = () => {
    setShowUPI(true);
    setTimeout(() => {
      setShowUPI(false);
      setIsPaid(true);
      localStorage.setItem('isPaid', 'true');
      setShowPaywall(false);
    }, 2500);
  };

  return (
    <div id="app-container" className="min-h-screen max-w-md mx-auto relative bg-base shadow-xl overflow-hidden font-sans">
      {/* Header */}
      <header id="main-header" className="p-6 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary/10 rounded-xl">
            <ChefHat className="text-primary w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Rasoi AI</h1>
        </div>
        <div className="text-[10px] uppercase tracking-wider bg-saffron/10 text-saffron-700 px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 border border-saffron/20 shadow-sm">
          <span className="text-sm">🎁</span>
          {isPaid ? "PRO UNLOCKED" : `${Math.max(0, INITIAL_FREE_USES - usageCount)} FREE LEFT`}
        </div>
      </header>

      <main id="main-content" className="p-6 pb-24">
        {view === 'home' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="space-y-2">
              <h2 className="text-4xl font-bold leading-tight text-ink">Aaj khane mein <br/><span className="text-primary">kya banayein?</span></h2>
              <p className="text-gray-500 text-lg">Apne ingredients type karein ya fridge ki photo khichein.</p>
            </div>

            {/* Photo Section */}
            <div 
              id="photo-upload-section"
              onClick={() => fileInputRef.current?.click()}
              className="relative aspect-video rounded-[32px] bg-white flex flex-col items-center justify-center cursor-pointer overflow-hidden group border border-gray-100 soft-depth hover:scale-[1.02] transition-transform duration-300"
            >
              {image ? (
                <img src={image} alt="Kitchen" className="w-full h-full object-cover" />
              ) : (
                <>
                  <div className="p-5 bg-saffron/5 rounded-3xl group-hover:bg-saffron/10 transition-colors">
                    <Camera className="w-10 h-10 text-saffron" />
                  </div>
                  <span className="mt-4 text-sm font-semibold text-gray-400">📸 Click a photo of your ingredients</span>
                </>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            {/* Input Section */}
            <div id="ingredient-input-section" className="space-y-5">
              <form onSubmit={handleAddIngredient} className="flex gap-2">
                <input 
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="e.g., Paneer, Palak, Tamatar..."
                  className="flex-1 px-6 py-5 bg-white border border-gray-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-saffron/10 transition-all text-lg soft-depth placeholder:text-gray-300"
                />
                <button 
                  type="submit"
                  className="bg-saffron text-white p-5 rounded-3xl hover:scale-105 active:scale-95 transition-transform shadow-lg shadow-saffron/20"
                >
                  <Plus />
                </button>
              </form>

              {/* Quick Suggestion Chips */}
              <div className="flex flex-wrap gap-2 pt-1">
                {['Quick Snax', 'Healthy Dinner', 'Kids Special', 'Desi Tadka'].map(tag => (
                  <button 
                    key={tag}
                    onClick={() => {
                      if (!ingredients.includes(tag)) setIngredients([...ingredients, tag]);
                    }}
                    className="text-xs font-semibold px-4 py-2 bg-white border border-gray-100 rounded-full text-gray-400 hover:text-primary hover:border-primary transition-colors soft-depth"
                  >
                    + {tag}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {ingredients.map(ing => (
                  <motion.span 
                    layout
                    key={ing}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-2 px-5 py-2.5 bg-ink text-white rounded-full text-sm font-medium shadow-xl"
                  >
                    {ing}
                    <X className="w-4 h-4 cursor-pointer text-white/50 hover:text-white" onClick={() => removeIngredient(ing)} />
                  </motion.span>
                ))}
              </div>
            </div>

            <button 
              id="analyze-button"
              onClick={handleAnalyze}
              disabled={loading || (ingredients.length === 0 && !image)}
              className="w-full bg-warm-gradient text-white py-6 rounded-[32px] text-xl font-bold flex items-center justify-center gap-3 shadow-2xl shadow-primary/30 disabled:opacity-50 disabled:grayscale transition-all active:scale-95 hover:brightness-110"
            >
              {loading ? <Loader2 className="animate-spin" /> : <>Recipes Dekhein <span className="animate-pulse">✨</span></>}
            </button>
          </motion.div>
        )}

        {view === 'suggestions' && suggestions && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            <div className="flex items-center gap-4 mb-2">
              <button onClick={() => setView('home')} className="p-2 hover:bg-gray-100 rounded-full">
                <ArrowRight className="rotate-180" />
              </button>
              <h2 className="text-2xl font-bold">Hamare Suggestions</h2>
            </div>
            
            <div id="suggestions-list" className="grid gap-5">
              {suggestions.dishes.map((dish, i) => (
                <motion.div 
                  key={dish.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  onClick={() => handleViewRecipe(dish.name)}
                  className="bg-white p-6 rounded-[32px] border border-gray-50 soft-depth cursor-pointer hover:scale-[1.02] transition-all group"
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h3 className="text-xl font-bold text-ink">{dish.name}</h3>
                      <p className="text-saffron text-lg font-serif italic">{dish.hindiName}</p>
                      <p className="text-gray-500 text-sm leading-relaxed">{dish.description}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-2xl group-hover:bg-saffron group-hover:text-white transition-colors">
                      <ArrowRight className="w-5 h-5" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {view === 'recipe' && selectedRecipe && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="flex items-center gap-4 mb-2">
              <button onClick={() => setView('suggestions')} className="p-2 hover:bg-gray-100 rounded-full">
                <ArrowRight className="rotate-180" />
              </button>
              <h2 className="text-2xl font-bold">Recipe Detail</h2>
            </div>

            <div id="recipe-card" className="bg-white rounded-[40px] p-8 soft-depth border border-gray-50 space-y-8">
              <div className="text-center space-y-2">
                <h3 className="text-3xl font-bold">{selectedRecipe.name}</h3>
                <p className="text-2xl text-primary font-serif italic">{selectedRecipe.hindiName}</p>
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-bold flex items-center gap-2">
                  <span className="w-3 h-3 bg-saffron rounded-full" />
                  Ingredients
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedRecipe.ingredients.map(ing => (
                    <span key={ing} className="text-xs bg-gray-50 px-4 py-2 rounded-full text-gray-600 font-medium border border-gray-100">
                      {ing}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-5">
                <h4 className="text-lg font-bold flex items-center gap-2 text-ink">
                  <span className="w-3 h-3 bg-primary rounded-full" />
                  Kitchen Vidhi (Steps)
                </h4>
                <div className="space-y-6">
                  {selectedRecipe.steps.map((step, i) => (
                    <div key={i} className="flex gap-4 items-start translate-x-1">
                      <span className="flex-shrink-0 w-8 h-8 bg-saffron/10 text-saffron font-bold rounded-full flex items-center justify-center text-sm">
                        {i + 1}
                      </span>
                      <p className="text-gray-700 leading-relaxed pt-1.5">{step}</p>
                    </div>
                  ))}
                </div>
              </div>

              <button 
                onClick={() => window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(selectedRecipe.videoSearchQuery)}`, '_blank')}
                className="w-full bg-[#FF0000] text-white py-5 rounded-3xl flex items-center justify-center gap-3 font-bold hover:brightness-110 transition-all shadow-lg shadow-red-200"
              >
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                   <div className="w-0 h-0 border-t-[5px] border-t-transparent border-l-[9px] border-l-white border-b-[5px] border-b-transparent ml-1" />
                </div>
                Watch Video for Help
              </button>
            </div>
          </motion.div>
        )}
      </main>

      {/* Paywall Overlay */}
      <AnimatePresence>
        {showPaywall && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex flex-col justify-end"
          >
            <motion.div 
              initial={{ y: 300 }}
              animate={{ y: 0 }}
              exit={{ y: 300 }}
              className="bg-white rounded-t-[48px] p-10 pb-12 space-y-8"
            >
              <div className="text-center space-y-3">
                <div className="w-20 h-20 bg-saffron/10 rounded-full flex items-center justify-center mx-auto mb-2 text-3xl">
                  🥘
                </div>
                <h3 className="text-2xl font-bold">Aage ki Suggestions <br/>Unlock Karein!</h3>
                <p className="text-gray-500 max-w-[250px] mx-auto">Sirf ₹1 mein unlimited cooking ideas ya share karke free!</p>
              </div>

              <div className="grid gap-4">
                <button 
                  onClick={handlePayment}
                  className="w-full bg-warm-gradient text-white py-6 rounded-3xl text-lg font-bold flex items-center justify-center gap-3 shadow-xl shadow-primary/20"
                >
                  <Wallet className="w-5 h-5" />
                  Pay ₹1 seamlessly
                </button>
                
                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100"></div></div>
                  <div className="relative flex justify-center text-[10px] tracking-widest font-bold"><span className="px-3 bg-white text-gray-300">OR</span></div>
                </div>

                <button 
                  onClick={handleShare}
                  className="w-full bg-[#25D366] text-white py-5 rounded-3xl text-lg font-bold flex items-center justify-center gap-3 shadow-xl shadow-green-100"
                >
                  <Share2 className="w-5 h-5" />
                  WhatsApp par share karein
                </button>
              </div>

              <button 
                onClick={() => setShowPaywall(false)}
                className="w-full text-gray-300 text-sm font-semibold py-2"
              >
                Abhi nahi, thodi der baad
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mock UPI Modal */}
      <AnimatePresence>
        {showUPI && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-white flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="w-24 h-24 bg-saffron/10 rounded-full flex items-center justify-center mb-6">
              <div className="animate-bounce">
                <Loader2 className="w-12 h-12 text-saffron animate-spin" />
              </div>
            </div>
            <h3 className="text-2xl font-bold mb-2">Connecting to UPI...</h3>
            <p className="text-gray-400">Processing your ₹1 payment</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Access Fab */}
      {view !== 'home' && (
        <button 
          onClick={() => setView('home')}
          className="fixed bottom-8 right-8 w-16 h-16 bg-warm-gradient text-white rounded-full shadow-2xl flex items-center justify-center z-40 active:scale-95 transition-transform"
        >
          <Plus className="w-8 h-8" />
        </button>
      )}

      {/* Bottom Nav Spacer */}
      <div className="h-20" />
    </div>
  );
}
