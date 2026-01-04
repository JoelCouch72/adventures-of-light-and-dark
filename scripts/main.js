/**
 * Adventures of Light & Dark
 * Main Application Entry Point
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Initialize panel navigation
  const navigation = new PanelNavigation();
  await navigation.init();

  // Expose for debugging if needed
  window.adventuresApp = {
    navigation
  };

  console.log('Adventures of Light & Dark initialized');
});
