import { track } from '../utils/events'
import { motion } from 'framer-motion'

export function AssistantLauncher({onOpen, isDarkMode, reduced}:{
  onOpen:()=>void; isDarkMode:boolean; reduced:boolean
}) {
  return (
    <motion.button
      onClick={()=>{track('nav_ai');onOpen()}}
      aria-haspopup="dialog"
      aria-label="Open The Fabri Assistant"
      title="The Fabri Assistant"
      initial={{ scale: 0.94 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.09 }}
      whileTap={{ scale: 0.93 }}
      transition={{ type: 'spring', stiffness: 360, damping: 22 }}
      className={`assistant-orb fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 md:right-5 md:bottom-5 z-40 group w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center shadow-2xl border transition-colors duration-300 ${
        isDarkMode
          ? 'bg-[#121216] border-white/15 text-white shadow-black/60'
          : 'bg-white border-black/10 text-[#111111] shadow-black/15'
      }`}
    >
      {/* Breathing outer aura */}
      <motion.span
        aria-hidden="true"
        animate={reduced ? { opacity: 0 } : { scale: [1, 1.24, 1], opacity: [0.45, 0, 0.45] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute inset-0 rounded-full border ${
          isDarkMode ? 'border-[#D4AF6A]/50' : 'border-[#7B1427]/45'
        }`}
      />

      {/* Orbital rotating accent arc */}
      <motion.span
        aria-hidden="true"
        animate={{ rotate: reduced ? 0 : 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        className={`absolute inset-1 rounded-full border border-dashed ${
          isDarkMode ? 'border-[#D4AF6A]/35' : 'border-[#7B1427]/30'
        }`}
      />

      {/* Live status beacon */}
      <span className="absolute top-1 right-1 flex h-2 w-2">
        <span
          className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
            isDarkMode ? 'bg-[#D4AF6A]' : 'bg-[#7B1427]'
          }`}
        />
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            isDarkMode ? 'bg-[#D4AF6A]' : 'bg-[#7B1427]'
          }`}
        />
      </span>

      <svg aria-hidden="true" className="absolute w-7 h-7" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M14 3C7 3 2 7 2 13c0 3 1.4 5.7 4 7.5L5 25l6-2.3 3 .3c7 0 12-4 12-10S21 3 14 3Z"/>
      </svg>
      <div className="relative flex items-center gap-[2px] -translate-y-px">
        {[0.55, 1, 0.72].map((h, i) => (
          <motion.span
            key={i}
            animate={reduced ? { scaleY:h } : { scaleY: [h, 1, 0.45, h] }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              delay: i * 0.18,
              ease: 'easeInOut',
            }}
            className={`w-[2px] h-2.5 rounded-full origin-center ${
              isDarkMode ? 'bg-white group-hover:bg-[#D4AF6A]' : 'bg-[#111111] group-hover:bg-[#7B1427]'
            } transition-colors`}
          />
        ))}
      </div>
    </motion.button>
  )
}
