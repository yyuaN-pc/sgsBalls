// ============================================================
// 弹窗组件
// ============================================================

export interface ModalConfig {
  title: string;
  body: string;
  buttons: {
    text: string;
    class?: string;
    onClick: () => void;
  }[];
}

export function showModal(config: ModalConfig): void {
  removeModal();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';

  overlay.innerHTML = `
    <div class="modal-content">
      <div class="modal-title">${config.title}</div>
      <div class="modal-body">${config.body}</div>
      <div class="modal-buttons" id="modal-buttons"></div>
    </div>
  `;

  document.body.appendChild(overlay);

  const buttonsContainer = overlay.querySelector('#modal-buttons')!;
  for (const btn of config.buttons) {
    const el = document.createElement('button');
    el.className = `pixel-btn ${btn.class || ''}`;
    el.textContent = btn.text;
    el.addEventListener('click', () => {
      removeModal();
      btn.onClick();
    });
    buttonsContainer.appendChild(el);
  }
}

export function removeModal(): void {
  const existing = document.getElementById('modal-overlay');
  if (existing) {
    existing.remove();
  }
}
