/**
 * Adventures of Light & Dark
 * Panel Navigation System
 */

class PanelNavigation {
  constructor() {
    this.narrative = null;
    this.flatPanels = [];
    this.currentIndex = 0;
    this.isTransitioning = false;

    // Touch handling
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchEndX = 0;
    this.touchEndY = 0;
    this.minSwipeDistance = 50;

    // DOM Elements
    this.elements = {
      titleScreen: document.getElementById('title-screen'),
      panelScreen: document.getElementById('panel-screen'),
      endScreen: document.getElementById('end-screen'),
      beginBtn: document.getElementById('begin-btn'),
      restartBtn: document.getElementById('restart-btn'),
      prevBtn: document.getElementById('prev-btn'),
      nextBtn: document.getElementById('next-btn'),
      actTitle: document.getElementById('act-title'),
      actNumber: document.querySelector('.act-number'),
      actName: document.querySelector('.act-name'),
      panelContent: document.getElementById('panel-content'),
      panelImage: document.getElementById('panel-image'),
      panelTitle: document.getElementById('panel-title'),
      panelDialogue: document.getElementById('panel-dialogue'),
      panelIntent: document.getElementById('panel-intent'),
      currentPanelNum: document.getElementById('current-panel'),
      totalPanels: document.getElementById('total-panels')
    };
  }

  async init() {
    await this.loadNarrative();
    this.flattenPanels();
    this.bindEvents();
    this.updateTotalPanels();
  }

  async loadNarrative() {
    try {
      const response = await fetch('data/narrative.json');
      this.narrative = await response.json();
      console.log('Narrative loaded:', this.narrative.title);
    } catch (error) {
      console.error('Failed to load narrative:', error);
      // Fallback: narrative might need to be loaded differently for file:// protocol
      console.warn('If running from file://, please use a local server: npx serve .');
    }
  }

  flattenPanels() {
    if (!this.narrative || !this.narrative.acts) {
      console.error('No narrative data available');
      return;
    }
    // Create a flat array of all panels with act context
    this.flatPanels = [];

    this.narrative.acts.forEach((act, actIndex) => {
      // Add act intro marker
      this.flatPanels.push({
        type: 'act-intro',
        act: act,
        actIndex: actIndex
      });

      // Add each panel
      act.panels.forEach((panel, panelIndex) => {
        this.flatPanels.push({
          type: 'panel',
          panel: panel,
          act: act,
          actIndex: actIndex,
          panelIndex: panelIndex,
          isFirstInAct: panelIndex === 0
        });
      });

      // Add breathing panel if exists
      if (act.breathingPanel) {
        this.flatPanels.push({
          type: 'breathing',
          panel: act.breathingPanel,
          act: act,
          actIndex: actIndex
        });
      }
    });
  }

  bindEvents() {
    // Button clicks
    this.elements.beginBtn.addEventListener('click', () => this.begin());
    this.elements.restartBtn.addEventListener('click', () => this.restart());
    this.elements.prevBtn.addEventListener('click', () => this.previous());
    this.elements.nextBtn.addEventListener('click', () => this.next());

    // Keyboard navigation
    document.addEventListener('keydown', (e) => this.handleKeydown(e));

    // Touch/swipe navigation
    document.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: true });
    document.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: true });

    // Image load handler
    this.elements.panelImage.addEventListener('load', () => {
      this.elements.panelImage.classList.add('loaded');
    });
  }

  handleTouchStart(e) {
    this.touchStartX = e.changedTouches[0].screenX;
    this.touchStartY = e.changedTouches[0].screenY;
  }

  handleTouchEnd(e) {
    if (this.isTransitioning) return;

    this.touchEndX = e.changedTouches[0].screenX;
    this.touchEndY = e.changedTouches[0].screenY;

    const deltaX = this.touchEndX - this.touchStartX;
    const deltaY = this.touchEndY - this.touchStartY;

    // Only handle horizontal swipes (ignore if vertical movement is greater)
    if (Math.abs(deltaX) < this.minSwipeDistance || Math.abs(deltaY) > Math.abs(deltaX)) {
      return;
    }

    // Swipe left = next, swipe right = previous
    if (deltaX < 0) {
      // Swiped left
      if (this.elements.panelScreen.classList.contains('active')) {
        this.next();
      } else if (this.elements.titleScreen.classList.contains('active')) {
        this.begin();
      }
    } else {
      // Swiped right
      if (this.elements.panelScreen.classList.contains('active')) {
        this.previous();
      }
    }
  }

  handleKeydown(e) {
    if (this.isTransitioning) return;

    switch (e.key) {
      case 'ArrowRight':
      case ' ':
        e.preventDefault();
        if (this.elements.panelScreen.classList.contains('active')) {
          this.next();
        } else if (this.elements.titleScreen.classList.contains('active')) {
          this.begin();
        }
        break;
      case 'ArrowLeft':
        e.preventDefault();
        this.previous();
        break;
      case 'Escape':
        this.restart();
        break;
    }
  }

  begin() {
    this.currentIndex = 0;
    this.showScreen('panel');
    this.renderCurrentPanel();
  }

  restart() {
    this.currentIndex = 0;
    this.showScreen('title');
  }

  next() {
    if (this.isTransitioning) return;

    const current = this.flatPanels[this.currentIndex];

    // If we're on an act intro, move to first panel
    if (current.type === 'act-intro') {
      this.currentIndex++;
      this.renderCurrentPanel();
      return;
    }

    // If we're at the end
    if (this.currentIndex >= this.flatPanels.length - 1) {
      this.showScreen('end');
      return;
    }

    this.currentIndex++;
    this.renderCurrentPanel();
  }

  previous() {
    if (this.isTransitioning || this.currentIndex <= 0) return;

    this.currentIndex--;

    // Skip act intros when going backwards
    const current = this.flatPanels[this.currentIndex];
    if (current.type === 'act-intro' && this.currentIndex > 0) {
      this.currentIndex--;
    }

    this.renderCurrentPanel();
  }

  showScreen(screen) {
    this.isTransitioning = true;

    const screens = {
      title: this.elements.titleScreen,
      panel: this.elements.panelScreen,
      end: this.elements.endScreen
    };

    Object.values(screens).forEach(s => s.classList.remove('active'));

    setTimeout(() => {
      screens[screen].classList.add('active');
      this.isTransitioning = false;
    }, 100);
  }

  renderCurrentPanel() {
    const current = this.flatPanels[this.currentIndex];

    if (!current) return;

    this.isTransitioning = true;

    // Reset classes
    this.elements.panelImage.classList.remove('loaded');
    this.elements.panelDialogue.classList.remove('visible');
    this.elements.panelIntent.classList.remove('visible');
    this.elements.panelContent.classList.remove('breathing');

    if (current.type === 'act-intro') {
      // Show act title screen
      this.showActIntro(current.act);
    } else {
      // Show panel
      this.showPanel(current);
    }

    this.updateNavigation();

    setTimeout(() => {
      this.isTransitioning = false;
    }, 600);
  }

  showActIntro(act) {
    // Hide panel content, show act title
    this.elements.actTitle.classList.remove('hidden');
    this.elements.panelContent.style.display = 'none';

    this.elements.actNumber.textContent = `Act ${this.numberToWord(act.number)}`;
    this.elements.actName.textContent = act.title;

    // Auto-advance after a moment
    setTimeout(() => {
      if (this.flatPanels[this.currentIndex]?.type === 'act-intro') {
        this.next();
      }
    }, 2500);
  }

  showPanel(current) {
    const panel = current.panel;

    // Hide act title, show panel content
    this.elements.actTitle.classList.add('hidden');
    this.elements.panelContent.style.display = 'flex';

    // Handle breathing panels
    if (current.type === 'breathing') {
      this.elements.panelContent.classList.add('breathing');
    }

    // Set image
    this.elements.panelImage.src = panel.image;

    // Set text
    this.elements.panelTitle.textContent = panel.title || '';

    if (panel.dialogue) {
      this.elements.panelDialogue.textContent = panel.dialogue;
      this.elements.panelDialogue.style.display = 'block';
      setTimeout(() => {
        this.elements.panelDialogue.classList.add('visible');
      }, 300);
    } else {
      this.elements.panelDialogue.style.display = 'none';
    }

    // Handle intent
    if (panel.intent) {
      this.elements.panelIntent.textContent = panel.intent;
      this.elements.panelIntent.classList.remove('hidden');
      setTimeout(() => {
        this.elements.panelIntent.classList.add('visible');
      }, 600);
    } else {
      this.elements.panelIntent.classList.add('hidden');
    }
  }

  updateNavigation() {
    // Update button states
    this.elements.prevBtn.disabled = this.currentIndex <= 0;

    // Count actual panels (not act intros)
    const panelItems = this.flatPanels.filter(p => p.type !== 'act-intro');
    const currentPanelIndex = panelItems.findIndex(p =>
      p === this.flatPanels[this.currentIndex]
    );

    if (currentPanelIndex >= 0) {
      this.elements.currentPanelNum.textContent = currentPanelIndex + 1;
    }
  }

  updateTotalPanels() {
    const panelItems = this.flatPanels.filter(p => p.type !== 'act-intro');
    this.elements.totalPanels.textContent = panelItems.length;
  }

  numberToWord(num) {
    const words = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
    return words[num] || num;
  }
}

// Export for use in main.js
window.PanelNavigation = PanelNavigation;
