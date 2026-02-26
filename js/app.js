/**
 * 天选测试 - 主应用逻辑
 * 纯前端实现，无后端依赖
 */
const App = (() => {
  // ============ 状态 ============
  const state = {
    currentStep: 1,
    totalSteps: 5,
    answers: {
      testType: null,   // city | partner | career
      zodiac: null,
      mbti: null,
      mood: null,
      color: null
    }
  };

  // ============ 标题轮播 ============
  const titles = ['天选城市', '天选伴侣', '天选职业'];
  let titleIndex = 0;
  let titleTimer = null;

  function startTitleRotation() {
    const el = document.getElementById('rotating-title');
    if (!el) return;
    titleTimer = setInterval(() => {
      titleIndex = (titleIndex + 1) % titles.length;
      el.style.opacity = '0';
      el.style.transform = 'translateY(-10px)';
      setTimeout(() => {
        el.textContent = titles[titleIndex];
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }, 300);
    }, 2000);
  }

  function stopTitleRotation() {
    if (titleTimer) clearInterval(titleTimer);
  }

  // ============ 页面导航 ============
  function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById(pageId);
    if (target) target.classList.add('active');
    window.scrollTo(0, 0);
  }

  function goToQuiz() {
    stopTitleRotation();
    showPage('page-quiz');
    updateProgress();
  }

  function goBack(pageId) {
    if (state.currentStep > 1) {
      state.currentStep--;
      showQuizStep(state.currentStep);
      updateProgress();
    } else {
      showPage(pageId);
      startTitleRotation();
    }
  }

  function goToLanding() {
    // 重置所有状态
    state.currentStep = 1;
    state.answers = { testType: null, zodiac: null, mbti: null, mood: null, color: null };
    // 清除所有选中状态
    document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
    // 重置步骤显示
    showQuizStep(1);
    updateProgress();
    showPage('page-landing');
    startTitleRotation();
  }

  // ============ 测试流程 ============
  function showQuizStep(step) {
    document.querySelectorAll('.quiz-step').forEach(s => s.classList.remove('active'));
    const target = document.getElementById(`step-${step}`);
    if (target) target.classList.add('active');
  }

  function updateProgress() {
    const fill = document.getElementById('progress-fill');
    const text = document.getElementById('step-text');
    if (fill) fill.style.width = `${(state.currentStep / state.totalSteps) * 100}%`;
    if (text) text.textContent = `${state.currentStep}/${state.totalSteps}`;
  }

  function selectOption(el, field) {
    // 清除同组的选中状态
    const parent = el.parentElement;
    parent.querySelectorAll('.selected').forEach(btn => btn.classList.remove('selected'));
    el.classList.add('selected');

    // 存储答案
    state.answers[field] = el.dataset.value;

    // 延时自动跳转下一步
    setTimeout(() => {
      if (state.currentStep < state.totalSteps) {
        state.currentStep++;
        showQuizStep(state.currentStep);
        updateProgress();
      } else {
        // 全部完成，跳支付页
        showPage('page-payment');
      }
    }, 400);
  }

  // ============ 支付（模拟） ============
  function handlePayment() {
    // 模拟支付成功 → 进入加载动画
    showPage('page-loading');
    runLoadingAnimation();
  }

  function runLoadingAnimation() {
    const steps = [
      document.getElementById('load-step-1'),
      document.getElementById('load-step-2'),
      document.getElementById('load-step-3'),
      document.getElementById('load-step-4')
    ];

    steps.forEach((step, index) => {
      setTimeout(() => {
        step.classList.add('show');
        if (index > 0) steps[index - 1].classList.add('done');
      }, 600 * (index + 1));
    });

    // 所有步骤完成后显示结果
    setTimeout(() => {
      steps[steps.length - 1].classList.add('done');
      generateResult();
      showPage('page-result');
    }, 600 * (steps.length + 1) + 400);
  }

  // ============ 结果生成算法 ============
  function generateResult() {
    const type = state.answers.testType || 'city';
    const pool = ResultData[type];
    if (!pool || pool.length === 0) return;

    // 基于用户输入的伪随机哈希选择
    const seed = hashAnswers(state.answers);
    const index = seed % pool.length;
    const result = pool[index];

    // 填充结果页
    const badgeEl = document.getElementById('result-badge');
    const titleEl = document.getElementById('result-main-title');
    const answerEl = document.getElementById('result-answer');
    const tagsEl = document.getElementById('result-tags');
    const descEl = document.getElementById('result-description');
    const fortuneEl = document.getElementById('fortune-text');
    const imageEl = document.getElementById('result-image');

    if (badgeEl) badgeEl.textContent = ResultData.typeLabels[type];
    if (titleEl) titleEl.textContent = ResultData.titleTemplates[type];
    if (answerEl) answerEl.textContent = `「${result.name}」`;

    // 标签
    if (tagsEl) {
      tagsEl.innerHTML = result.tags
        .map(t => `<span class="result-tag">#${t}</span>`)
        .join('');
    }

    if (descEl) descEl.textContent = result.description;
    if (fortuneEl) fortuneEl.textContent = result.fortune;

    // 图片
    if (imageEl) {
      imageEl.src = result.image;
      imageEl.alt = result.name;
      // 兜底：图片加载失败时使用渐变色背景
      imageEl.onerror = () => {
        imageEl.style.display = 'none';
        imageEl.parentElement.style.background =
          'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
      };
    }

    // 今日测试人数（随机化真实感）
    const todayCount = document.getElementById('today-count');
    if (todayCount) {
      const count = 1000 + Math.floor(Math.random() * 800);
      todayCount.textContent = count.toLocaleString();
    }
  }

  /**
   * 简单哈希函数：将所有答案值拼接后计算哈希
   * 相同输入 → 相同输出（给用户一种"命中注定"的感觉）
   */
  function hashAnswers(answers) {
    const str = Object.values(answers).filter(Boolean).join('|');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit int
    }
    return Math.abs(hash);
  }

  // ============ 分享功能 ============
  async function shareResult() {
    const card = document.getElementById('result-card');
    if (!card) return;

    // 检查 html2canvas 是否可用
    if (typeof html2canvas === 'undefined') {
      showToast('📸 长按页面截图即可保存分享～');
      return;
    }

    showToast('正在生成分享图片…');

    try {
      const canvas = await html2canvas(card, {
        backgroundColor: '#1A1128',
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
        // 图片加载超时
        imageTimeout: 5000
      });

      const imgData = canvas.toDataURL('image/png');

      // 尝试唤起系统分享（仅移动端支持）
      if (navigator.share && navigator.canShare) {
        try {
          const blob = await (await fetch(imgData)).blob();
          const file = new File([blob], '天选测试结果.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: '天选测试结果',
              text: '我在天选测试里获得了专属结果！快来试试～',
              files: [file]
            });
            return;
          }
        } catch (e) {
          // 分享 API 失败，降级到图片预览
        }
      }

      // 降级：显示图片让用户长按保存
      showImageModal(imgData);
    } catch (error) {
      console.error('截图失败:', error);
      showToast('📸 长按页面截图即可保存分享～');
    }
  }

  function showImageModal(imgSrc) {
    // 移除旧的 modal
    const old = document.querySelector('.modal-overlay');
    if (old) old.remove();

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <button class="modal-close" onclick="this.parentElement.remove()">✕</button>
      <img src="${imgSrc}" alt="分享图片" />
      <p class="modal-tip">📲 长按图片保存到相册</p>
    `;
    document.body.appendChild(modal);

    // 动画显示
    requestAnimationFrame(() => modal.classList.add('show'));

    // 点击背景关闭
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
  }

  // ============ 再测一次 ============
  function retake() {
    // 保留测试类型选择状态，清除其他答案
    state.currentStep = 1;
    state.answers = {
      testType: null,
      zodiac: null,
      mbti: null,
      mood: null,
      color: null
    };

    // 清除选中状态
    document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));

    // 重置 loading 步骤
    document.querySelectorAll('.load-step').forEach(s => {
      s.classList.remove('show', 'done');
    });

    // 回到第一步
    showQuizStep(1);
    updateProgress();
    showPage('page-quiz');
  }

  // ============ Toast 提示 ============
  function showToast(message, duration = 2500) {
    // 移除已有 toast
    const old = document.querySelector('.toast');
    if (old) old.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // ============ 初始化 ============
  function init() {
    startTitleRotation();

    // 设置标题动画 CSS
    const rotatingTitle = document.getElementById('rotating-title');
    if (rotatingTitle) {
      rotatingTitle.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    }
  }

  // DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ============ 公开 API ============
  return {
    goToQuiz,
    goBack,
    goToLanding,
    selectOption,
    handlePayment,
    shareResult,
    retake
  };
})();
