import React from 'react';
import {
  BatteryCharging,
  BookOpen,
  BriefcaseMedical,
  Camera,
  FileText,
  Flashlight,
  KeyRound,
  Package,
  PenTool,
  Plug,
  Scissors,
  Shirt,
  Sparkles,
  Usb,
  Utensils,
  Wrench,
} from 'lucide-react';

export function resolveItemVisualToken(name: string, keywords = '') {
  const text = `${name} ${keywords}`.toLowerCase();

  if (text.includes('pen drive') || text.includes('usb') || text.includes('sd card') || text.includes('flash')) {
    return { Icon: Usb, bg: 'bg-indigo-50 dark:bg-indigo-950/50', fg: 'text-indigo-700 dark:text-indigo-300' };
  }
  if (text.includes('key') || text.includes('padlock')) {
    return { Icon: KeyRound, bg: 'bg-amber-50 dark:bg-amber-950/50', fg: 'text-amber-700 dark:text-amber-300' };
  }
  if (text.includes('battery') || text.includes('power bank')) {
    return { Icon: BatteryCharging, bg: 'bg-emerald-50 dark:bg-emerald-950/50', fg: 'text-emerald-700 dark:text-emerald-300' };
  }
  if (text.includes('charger') || text.includes('cable') || text.includes('adapter') || text.includes('plug') || text.includes('hdmi')) {
    return { Icon: Plug, bg: 'bg-sky-50 dark:bg-sky-950/50', fg: 'text-sky-700 dark:text-sky-300' };
  }
  if (text.includes('flashlight') || text.includes('torch') || text.includes('bulb') || text.includes('candle')) {
    return { Icon: Flashlight, bg: 'bg-yellow-50 dark:bg-yellow-950/50', fg: 'text-yellow-700 dark:text-yellow-300' };
  }
  if (text.includes('band') || text.includes('med') || text.includes('first aid') || text.includes('vitamin') || text.includes('thermo') || text.includes('antiseptic') || text.includes('gauze') || text.includes('allergy') || text.includes('cough') || text.includes('sanitizer') || text.includes('mask')) {
    return { Icon: BriefcaseMedical, bg: 'bg-rose-50 dark:bg-rose-950/50', fg: 'text-rose-700 dark:text-rose-300' };
  }
  if (text.includes('passport') || text.includes('certif') || text.includes('insurance') || text.includes('lease') || text.includes('deed') || text.includes('warranty') || text.includes('tax') || text.includes('record') || text.includes('document') || text.includes('cash') || text.includes('manual')) {
    return { Icon: FileText, bg: 'bg-slate-100 dark:bg-slate-800/70', fg: 'text-slate-700 dark:text-slate-200' };
  }
  if (text.includes('screw') || text.includes('hammer') || text.includes('wrench') || text.includes('pliers') || text.includes('tool') || text.includes('nail') || text.includes('allen') || text.includes('duct')) {
    return { Icon: Wrench, bg: 'bg-orange-50 dark:bg-orange-950/50', fg: 'text-orange-700 dark:text-orange-300' };
  }
  if (text.includes('scissor') || text.includes('cutter') || text.includes('knife')) {
    return { Icon: Scissors, bg: 'bg-stone-100 dark:bg-stone-800/70', fg: 'text-stone-700 dark:text-stone-300' };
  }
  if (text.includes('clean') || text.includes('cloth') || text.includes('sponge') || text.includes('laundry') || text.includes('trash') || text.includes('stain') || text.includes('lint') || text.includes('glove')) {
    return { Icon: Sparkles, bg: 'bg-teal-50 dark:bg-teal-950/50', fg: 'text-teal-700 dark:text-teal-300' };
  }
  if (text.includes('tea') || text.includes('coffee') || text.includes('spice') || text.includes('foil') || text.includes('ziplock') || text.includes('opener') || text.includes('spoon') || text.includes('peeler') || text.includes('kitchen')) {
    return { Icon: Utensils, bg: 'bg-emerald-50 dark:bg-emerald-950/50', fg: 'text-emerald-700 dark:text-emerald-300' };
  }
  if (text.includes('pen') || text.includes('pencil') || text.includes('note') || text.includes('book') || text.includes('journal') || text.includes('stapler') || text.includes('paper') || text.includes('ruler') || text.includes('marker')) {
    return { Icon: text.includes('book') || text.includes('journal') ? BookOpen : PenTool, bg: 'bg-amber-50 dark:bg-amber-950/40', fg: 'text-amber-800 dark:text-amber-200' };
  }
  if (text.includes('sock') || text.includes('belt') || text.includes('scarf') || text.includes('sheet') || text.includes('towel') || text.includes('sew') || text.includes('hair')) {
    return { Icon: Shirt, bg: 'bg-purple-50 dark:bg-purple-950/40', fg: 'text-purple-700 dark:text-purple-300' };
  }
  if (text.includes('camera') || text.includes('photo')) {
    return { Icon: Camera, bg: 'bg-cyan-50 dark:bg-cyan-950/40', fg: 'text-cyan-700 dark:text-cyan-300' };
  }

  return { Icon: Package, bg: 'bg-[#F3EDE2] dark:bg-[#232B40]', fg: 'text-[#5E554B] dark:text-[#C5CDE0]' };
}

export const ItemIconBadge: React.FC<{
  name: string;
  keywords?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ name, keywords = '', size = 'md' }) => {
  const { Icon, bg, fg } = resolveItemVisualToken(name, keywords);
  const dims =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
        ? 'w-24 h-24 rounded-2xl'
        : 'w-12 h-12 rounded-xl';
  const iconDims =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-5 h-5';

  return (
    <div
      className={`${dims} ${bg} ${fg} border border-black/5 dark:border-white/10 flex items-center justify-center shrink-0`}
    >
      <Icon className={iconDims} />
    </div>
  );
};
