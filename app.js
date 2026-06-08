// State Management
let state = {
  h2Count: 4,
  o2Count: 2,
  isReacted: false,
  currentMission: null,
};

// Available Missions
const missions = [
  {
    targetH2O: 4,
    perfectOnly: true,
    desc: "물 분자 4개를 만드세요. 단, 남는 반응물이 없어야 합니다."
  },
  {
    targetH2O: 6,
    perfectOnly: true,
    desc: "물 분자 6개를 만드세요. 단, 남는 반응물이 없어야 합니다."
  },
  {
    targetH2O: 4,
    perfectOnly: false,
    desc: "물 분자 4개를 만드세요. (남는 반응물이 있어도 괜찮습니다.)"
  },
  {
    targetH2O: 8,
    perfectOnly: true,
    desc: "물 분자 8개를 만드세요. 단, 남는 반응물이 없어야 합니다."
  }
];

// DOM Elements
const sliderH2 = document.getElementById('slider-h2');
const sliderO2 = document.getElementById('slider-o2');
const valH2 = document.getElementById('h2-val');
const valO2 = document.getElementById('o2-val');
const btnReact = document.getElementById('btn-react');
const btnReset = document.getElementById('btn-reset');
const btnNewMission = document.getElementById('btn-new-mission');
const missionText = document.getElementById('mission-text');
const missionCondition = document.getElementById('mission-condition');
const missionStatus = document.getElementById('mission-status');

const tableBeforeH2 = document.getElementById('table-before-h2');
const tableBeforeO2 = document.getElementById('table-before-o2');
const tableBeforeH2O = document.getElementById('table-before-h2o');
const tableChangeH2 = document.getElementById('table-change-h2');
const tableChangeO2 = document.getElementById('table-change-o2');
const tableChangeH2O = document.getElementById('table-change-h2o');
const tableAfterH2 = document.getElementById('table-after-h2');
const tableAfterO2 = document.getElementById('table-after-o2');
const tableAfterH2O = document.getElementById('table-after-h2o');
const limitingResult = document.getElementById('limiting-agent');

const poolH2 = document.getElementById('pool-h2');
const poolO2 = document.getElementById('pool-o2');
const poolH2O = document.getElementById('pool-h2o');
const poolRemnants = document.getElementById('pool-remnants');

const canvasStage = document.getElementById('canvas-stage');
const stageResultLayer = document.getElementById('stage-result-layer');
const reactionLight = document.getElementById('reaction-light');

// Initialization
function init() {
  setupEventListeners();
  loadMission(missions[0]);
  updateStateFromSliders();
}

function setupEventListeners() {
  sliderH2.addEventListener('input', () => {
    if (!state.isReacted) {
      updateStateFromSliders();
    } else {
      sliderH2.value = state.h2Count; // lock sliders during reaction
    }
  });

  sliderO2.addEventListener('input', () => {
    if (!state.isReacted) {
      updateStateFromSliders();
    } else {
      sliderO2.value = state.o2Count;
    }
  });

  btnReact.addEventListener('click', runReaction);
  btnReset.addEventListener('click', resetSimulator);
  btnNewMission.addEventListener('click', selectRandomMission);
}

function selectRandomMission() {
  const currentIndex = missions.indexOf(state.currentMission);
  let nextIndex = currentIndex;
  while (nextIndex === currentIndex) {
    nextIndex = Math.floor(Math.random() * missions.length);
  }
  loadMission(missions[nextIndex]);
  resetSimulator();
}

function loadMission(mission) {
  state.currentMission = mission;
  missionText.innerText = `물 분자 ${mission.targetH2O}개를 만드세요!`;
  missionCondition.innerText = mission.perfectOnly 
    ? "단, 반응 완료 후 남는 반응물이 없어야 합니다 (완전 반응)."
    : "남는 반응물이 존재해도 반응만 완료되면 클리어!";
  missionStatus.className = "mission-status status-pending";
  missionStatus.innerText = "미션 수행 대기 중...";
}

function updateStateFromSliders() {
  state.h2Count = parseInt(sliderH2.value);
  state.o2Count = parseInt(sliderO2.value);

  valH2.innerText = `${state.h2Count} 개`;
  valO2.innerText = `${state.o2Count} 개`;

  updateQuantitativeTableBeforeOnly();
  renderReactantsPool();
}

// Draw reactant molecules on the layout
function renderReactantsPool() {
  poolH2.innerHTML = '';
  poolO2.innerHTML = '';

  // Draw H2
  for (let i = 0; i < state.h2Count; i++) {
    const el = createMoleculeElement('h2');
    positionMoleculeRandomly(el, poolH2);
  }

  // Draw O2
  for (let i = 0; i < state.o2Count; i++) {
    const el = createMoleculeElement('o2');
    positionMoleculeRandomly(el, poolO2);
  }
}

function createMoleculeElement(type) {
  const el = document.createElement('div');
  el.className = `molecule mol-${type} floating`;
  if (type === 'h2o') {
    const o = document.createElement('div');
    o.className = 'mol-h2o-o';
    const h1 = document.createElement('div');
    h1.className = 'mol-h2o-h1';
    const h2 = document.createElement('div');
    h2.className = 'mol-h2o-h2';
    el.appendChild(o);
    el.appendChild(h1);
    el.appendChild(h2);
  }
  return el;
}

function positionMoleculeRandomly(el, container) {
  container.appendChild(el);
  const containerWidth = container.clientWidth - el.clientWidth;
  const containerHeight = container.clientHeight - el.clientHeight;

  // Distribute nicely
  const left = Math.max(5, Math.random() * (containerWidth > 0 ? containerWidth : 100));
  const top = Math.max(5, Math.random() * (containerHeight > 0 ? containerHeight : 250));

  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

function updateQuantitativeTableBeforeOnly() {
  tableBeforeH2.innerText = state.h2Count;
  tableBeforeO2.innerText = state.o2Count;
  tableBeforeH2O.innerText = 0;

  tableChangeH2.innerText = 0;
  tableChangeO2.innerText = 0;
  tableChangeH2O.innerText = 0;

  tableAfterH2.innerText = 0;
  tableAfterO2.innerText = 0;
  tableAfterH2O.innerText = 0;

  limitingResult.innerText = '-';
}

// Stoichiometry Algorithm
function calculateReaction() {
  const beforeH2 = state.h2Count;
  const beforeO2 = state.o2Count;

  // Reacts in 2:1 ratio
  // H2 / 2 vs O2 / 1
  const maxH2OByH2 = beforeH2;
  const maxH2OByO2 = beforeO2 * 2;
  
  const actualH2O = Math.min(maxH2OByH2, maxH2OByO2);
  
  const changeH2 = actualH2O;
  const changeO2 = actualH2O / 2;
  const changeH2O = actualH2O;

  const afterH2 = beforeH2 - changeH2;
  const afterO2 = beforeO2 - changeO2;
  const afterH2O = changeH2O;

  let limitingAgentName = '-';
  if (beforeH2 > 0 || beforeO2 > 0) {
    if (beforeH2 / 2 < beforeO2) {
      limitingAgentName = '수소(H₂)';
    } else if (beforeH2 / 2 > beforeO2) {
      limitingAgentName = '산소(O₂)';
    } else {
      limitingAgentName = '없음 (완전 반응)';
    }
  }

  return {
    beforeH2, beforeO2,
    changeH2, changeO2, changeH2O,
    afterH2, afterO2, afterH2O,
    limitingAgentName
  };
}

// React Animation Orchestration
function runReaction() {
  if (state.isReacted) return;
  state.isReacted = true;

  btnReact.disabled = true;
  sliderH2.disabled = true;
  sliderO2.disabled = true;

  const res = calculateReaction();

  // Get all current active molecule DOM elements
  const h2Mols = Array.from(poolH2.querySelectorAll('.molecule'));
  const o2Mols = Array.from(poolO2.querySelectorAll('.molecule'));

  const chamber = document.getElementById('stage-reaction-zone');
  const chamberRect = chamber.getBoundingClientRect();
  const poolH2Rect = poolH2.getBoundingClientRect();
  const poolO2Rect = poolO2.getBoundingClientRect();

  // We will pull the reacting molecules to the center
  const reactingH2Count = res.changeH2;
  const reactingO2Count = res.changeO2;

  const reactingH2 = h2Mols.slice(0, reactingH2Count);
  const reactingO2 = o2Mols.slice(0, reactingO2Count);
  const remainingH2 = h2Mols.slice(reactingH2Count);
  const remainingO2 = o2Mols.slice(reactingO2Count);

  // 1. Move reacting molecules to the center chamber
  reactingH2.forEach((mol, idx) => {
    mol.classList.remove('floating');
    const molRect = mol.getBoundingClientRect();
    const targetX = chamberRect.left + chamberRect.width / 2 - molRect.width / 2 - poolH2Rect.left + (idx * 5 - 15);
    const targetY = chamberRect.top + chamberRect.height / 2 - molRect.height / 2 - poolH2Rect.top + (idx * 15 - 30);
    mol.style.transform = `translate(${targetX}px, ${targetY}px) scale(0.85)`;
  });

  reactingO2.forEach((mol, idx) => {
    mol.classList.remove('floating');
    const molRect = mol.getBoundingClientRect();
    const targetX = chamberRect.left + chamberRect.width / 2 - molRect.width / 2 - poolO2Rect.left + (idx * 5 - 15);
    const targetY = chamberRect.top + chamberRect.height / 2 - molRect.height / 2 - poolO2Rect.top + (idx * 15 - 15);
    mol.style.transform = `translate(${targetX}px, ${targetY}px) scale(0.85)`;
  });

  // Remaining molecules move slightly aside
  remainingH2.forEach(mol => {
    mol.style.opacity = '0.5';
  });
  remainingO2.forEach(mol => {
    mol.style.opacity = '0.5';
  });

  // 2. Bond-Breaking stage (1.2 seconds later): Turn H2 and O2 into separated atomic icons in the center
  setTimeout(() => {
    reactionLight.classList.add('active');

    // Make reacting molecules split / morph into single atomic spheres inside the chamber
    reactingH2.forEach(mol => {
      mol.style.transform += ' scale(0)';
      mol.style.opacity = '0';
    });
    reactingO2.forEach(mol => {
      mol.style.transform += ' scale(0)';
      mol.style.opacity = '0';
    });

    // Create intermediate free Hydrogen (H) and Oxygen (O) atoms floating in chamber
    const freeAtomsContainer = document.createElement('div');
    freeAtomsContainer.id = 'free-atoms-zone';
    freeAtomsContainer.style.position = 'absolute';
    freeAtomsContainer.style.width = '100%';
    freeAtomsContainer.style.height = '100%';
    freeAtomsContainer.style.top = '0';
    freeAtomsContainer.style.left = '0';
    freeAtomsContainer.style.pointerEvents = 'none';
    chamber.appendChild(freeAtomsContainer);

    const numHAtoms = reactingH2Count * 2;
    const numOAtoms = reactingO2Count * 2;

    for (let i = 0; i < numHAtoms; i++) {
      const hAtom = document.createElement('div');
      hAtom.className = 'atom-h';
      hAtom.style.position = 'absolute';
      hAtom.style.width = '14px';
      hAtom.style.height = '14px';
      hAtom.style.borderRadius = '50%';
      hAtom.style.background = 'radial-gradient(circle, #ffffff 0%, #b2ebf2 100%)';
      hAtom.style.border = '1px solid #80deea';
      hAtom.style.left = `${20 + Math.random() * 40}px`;
      hAtom.style.top = `${20 + Math.random() * 40}px`;
      hAtom.style.transition = 'all 0.8s ease-in-out';
      freeAtomsContainer.appendChild(hAtom);
    }

    for (let i = 0; i < numOAtoms; i++) {
      const oAtom = document.createElement('div');
      oAtom.className = 'atom-o';
      oAtom.style.position = 'absolute';
      oAtom.style.width = '20px';
      oAtom.style.height = '20px';
      oAtom.style.borderRadius = '50%';
      oAtom.style.background = 'radial-gradient(circle, #ff8787 0%, #c92a2a 100%)';
      oAtom.style.border = '1px solid #fa5252';
      oAtom.style.left = `${15 + Math.random() * 40}px`;
      oAtom.style.top = `${15 + Math.random() * 40}px`;
      oAtom.style.transition = 'all 0.8s ease-in-out';
      freeAtomsContainer.appendChild(oAtom);
    }

    // 3. Recombination stage (2.2 seconds later): Morph atoms into water molecules (H2O) in the chamber
    setTimeout(() => {
      // Clear atomic elements
      freeAtomsContainer.style.opacity = '0';
      freeAtomsContainer.style.transition = 'opacity 0.4s';
      setTimeout(() => freeAtomsContainer.remove(), 400);

      // Show intermediate assembled H2O molecules floating in the center
      const tempH2Os = [];
      for (let i = 0; i < res.afterH2O; i++) {
        const h2oEl = createMoleculeElement('h2o');
        h2oEl.classList.remove('floating');
        h2oEl.style.position = 'absolute';
        h2oEl.style.left = `${15 + Math.random() * 30}px`;
        h2oEl.style.top = `${15 + Math.random() * 40}px`;
        h2oEl.style.transform = 'scale(0)';
        h2oEl.style.transition = 'all 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        chamber.appendChild(h2oEl);
        tempH2Os.push(h2oEl);
        
        // Force reflow and scale up
        setTimeout(() => {
          h2oEl.style.transform = 'scale(1)';
        }, 50);
      }

      // 4. Move products to the result panels (3.4 seconds later)
      setTimeout(() => {
        // Hide initial reactant stage, show result layer cleanly
        canvasStage.style.opacity = '0.1';
        stageResultLayer.style.display = 'grid';
        stageResultLayer.style.opacity = '1';

        // Render final static locations
        poolH2O.innerHTML = '';
        poolRemnants.innerHTML = '';

        for (let i = 0; i < res.afterH2O; i++) {
          const el = createMoleculeElement('h2o');
          positionMoleculeRandomly(el, poolH2O);
        }

        // Leftovers are remaining molecules (which didn't enter the reaction chamber)
        for (let i = 0; i < res.afterH2; i++) {
          const el = createMoleculeElement('h2');
          positionMoleculeRandomly(el, poolRemnants);
        }

        for (let i = 0; i < res.afterO2; i++) {
          const el = createMoleculeElement('o2');
          positionMoleculeRandomly(el, poolRemnants);
        }

        // Remove the temporary assembled H2O molecules from the chamber
        tempH2Os.forEach(el => el.remove());

        // Update quantitative table fully
        tableChangeH2.innerText = `-${res.changeH2}`;
        tableChangeO2.innerText = `-${res.changeO2}`;
        tableChangeH2O.innerText = `+${res.changeH2O}`;

        tableAfterH2.innerText = res.afterH2;
        tableAfterO2.innerText = res.afterO2;
        tableAfterH2O.innerText = res.afterH2O;

        limitingResult.innerText = res.limitingAgentName;

        // Check mission status
        evaluateMission(res);
      }, 1200);

    }, 1000);

  }, 1200);
}

function evaluateMission(res) {
  const mission = state.currentMission;
  if (!mission) return;

  const matchesQuantity = res.afterH2O === mission.targetH2O;
  const matchesPerfect = !mission.perfectOnly || (res.afterH2 === 0 && res.afterO2 === 0);

  if (matchesQuantity && matchesPerfect) {
    missionStatus.className = "mission-status status-success";
    missionStatus.innerText = "🎉 미션 성공! 완벽한 양적 관계 매칭입니다!";
  } else {
    missionStatus.className = "mission-status status-failed";
    
    let reason = "";
    if (!matchesQuantity) {
      reason += `물 분자 수 부족/초과 (목표: ${mission.targetH2O}개, 결과: ${res.afterH2O}개). `;
    }
    if (!matchesPerfect) {
      reason += `남는 반응물(수소: ${res.afterH2}개, 산소: ${res.afterO2}개)이 있습니다.`;
    }
    missionStatus.innerText = `❌ 미션 실패: ${reason}`;
  }
}

function resetSimulator() {
  state.isReacted = false;
  
  btnReact.disabled = false;
  sliderH2.disabled = false;
  sliderO2.disabled = false;

  canvasStage.style.opacity = '1';
  stageResultLayer.style.display = 'none';
  reactionLight.className = 'reaction-light';

  updateStateFromSliders();
}

// Run init
window.addEventListener('DOMContentLoaded', init);
