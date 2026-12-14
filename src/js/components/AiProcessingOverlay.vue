<template>
  <div
    class="ai-processing-overlay"
    role="status"
    aria-live="polite"
  >
    <div class="ai-processing-card">
      <span
        class="ai-processing-sparkle"
        aria-hidden="true"
      >✦</span>
      <span class="ai-processing-message">{{ message }}</span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AiProcessingOverlay',
  props: {
    message: {
      type: String,
      default: ''
    }
  }
}
</script>

<style>
.ai-processing-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  background-color: rgba(255, 255, 255, 0.58);
  padding: 2px 8px;
  box-shadow:
    0 0 10px rgba(66, 133, 244, 0.24),
    0 0 18px rgba(155, 114, 203, 0.18);
}

.ai-processing-overlay::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 6px;
  padding: 2px;
  background: linear-gradient(
    90deg,
    #4285f4,
    #9b72cb,
    #d96570,
    #fbbc04,
    #34a853,
    #4285f4
  );
  background-size: 300% 100%;
  animation: ai-border-shimmer 2.2s linear infinite;
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  mask-composite: exclude;
  pointer-events: none;
}

.ai-processing-card {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 14px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(66, 133, 244, 0.32);
  box-shadow:
    0 2px 10px rgba(66, 133, 244, 0.14),
    0 0 12px rgba(161, 66, 244, 0.12);
  color: #1f2937;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.02em;
}

.ai-processing-sparkle {
  display: inline-block;
  font-size: 13px;
  background: linear-gradient(135deg, #4285f4, #9b72cb, #d96570, #34a853);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ai-sparkle-pulse 1.6s ease-in-out infinite;
}

@keyframes ai-sparkle-pulse {
  0%, 100% {
    transform: scale(1) rotate(0deg);
    opacity: 0.85;
  }
  50% {
    transform: scale(1.22) rotate(12deg);
    opacity: 1;
  }
}

@keyframes ai-border-shimmer {
  0% {
    background-position: 0% 50%;
  }
  100% {
    background-position: 300% 50%;
  }
}
</style>
