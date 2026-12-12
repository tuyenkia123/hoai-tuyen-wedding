import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import sections from './sections.json';
import './extra.css';
import {musicConfig, giftAccounts} from './wedding-config';
import {
  createSharedRsvp,
  createSharedWish,
  deleteSharedRsvp,
  deleteSharedWish,
  getSharedRsvps,
  getSharedWishes,
  migrateLocalWeddingData,
} from './wedding-api';

const names = 'Nguyễn Văn Tuyển & Hoàng Thị Hoài';
const addresses = [
  'TDP Thanh Khê, phường Trí Quả, thành phố Bắc Ninh',
  'TDP Đình Tổ, phường Trí Quả, thành phố Bắc Ninh',
];
const flowerColors = ['#3a5a2c', '#5a8040', '#7da55c', '#aac98a', '#cfe0b8', '#e8f0dc', '#ffffff'];
const ambientFlowers = Array.from({length: 12}, (_, index) => ({
  id: index,
  left: (index * 37 + 7) % 96,
  color: flowerColors[index % flowerColors.length],
  size: 11 + (index * 7) % 14,
  duration: 18 + (index * 5) % 9,
  delay: -((index * 3.7) % 24),
  sway: -30 + (index * 17) % 61,
}));
const burstFlowers = Array.from({length: 32}, (_, index) => {
  const angle = (Math.PI * 2 * index) / 32 + ((index % 3) - 1) * 0.13;
  const radius = 100 + (index * 29) % 210;
  return {
    id: index,
    color: flowerColors[index % flowerColors.length],
    size: 10 + (index * 11) % 16,
    dx: Math.cos(angle) * radius,
    dy: Math.sin(angle) * radius,
    rotation: -160 + (index * 67) % 340,
    delay: (index % 8) * 0.018,
  };
});

function FlowerIcon() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <g>{[0, 60, 120, 180, 240, 300].map(rotation => <ellipse key={rotation} cx="12" cy="5" rx="2.2" ry="4.5" transform={`rotate(${rotation} 12 12)`}/>)}</g>
    <circle cx="12" cy="12" r="1.8" fillOpacity=".45"/>
  </svg>;
}

function OpeningCover({phase, onOpen}) {
  const opening = phase !== 'idle';
  return <div className={`opening-v5 opening-v5--${phase}`} data-landing-screenshot-id="invite-envelope">
    <div className="ambient-flowers" aria-hidden="true">
      {ambientFlowers.map(flower => <span key={flower.id} style={{left: `${flower.left}%`, color: flower.color, width: flower.size, height: flower.size, '--flower-duration': `${flower.duration}s`, '--flower-delay': `${flower.delay}s`, '--flower-sway': `${flower.sway}px`}}><FlowerIcon/></span>)}
    </div>
    {opening && <div className="burst-flowers" aria-hidden="true">
      {burstFlowers.map(flower => <span key={flower.id} style={{color: flower.color, width: flower.size, height: flower.size, '--burst-x': `${flower.dx}px`, '--burst-y': `${flower.dy}px`, '--burst-rotation': `${flower.rotation}deg`, '--burst-delay': `${flower.delay}s`}}><FlowerIcon/></span>)}
    </div>}
    <div className="envelope-v5">
      <div className="seal-v5" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg></div>
      {opening && <div className="seal-ring-v5" aria-hidden="true"/>}
      <div className="envelope-paper-v5">
        <img className="envelope-flower envelope-flower--left" src="/assets/hoanho2-1.webp" alt="" aria-hidden="true"/>
        <img className="envelope-flower envelope-flower--right" src="/assets/hoanho3-1.webp" alt="" aria-hidden="true"/>
        <div className="envelope-copy-v5">
          <h1><span>Văn Tuyển</span><i>&amp;</i><span>Hoàng Hoài</span></h1>
          <div className="envelope-date-v5"><b/>27 tháng 12, 2026<b/></div>
          <div className="envelope-guest-v5"><strong>Thân mời</strong></div>
          <p>Trân trọng kính mời bạn đến chung vui trong ngày trọng đại của chúng tôi.</p>
          <button type="button" onClick={onOpen} disabled={opening}><span aria-hidden="true">✦</span><em>Mở thiệp</em><span aria-hidden="true">✦</span></button>
        </div>
      </div>
    </div>
  </div>;
}

function AdminShell({title, subtitle, children}) {
  useEffect(() => window.scrollTo(0, 0), []);
  return <main className="admin-page">
    <header className="admin-header"><div><p>Văn Tuyển & Hoàng Hoài</p><h1>{title}</h1><span>{subtitle}</span></div><a href="/">← Xem thiệp</a></header>
    {children}
  </main>;
}

function WishesAdmin() {
  const [wishes, setWishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    migrateLocalWeddingData().then(getSharedWishes).then(setWishes).catch(() => setLoadError('Không tải được dữ liệu dùng chung.')).finally(() => setLoading(false));
  }, []);
  async function deleteWish(wish) {
    if (!window.confirm(`Xóa lời chúc của ${wish.name}?`)) return;
    await deleteSharedWish(wish.id);
    setWishes(current => current.filter(item => item.id !== wish.id));
  }
  return <AdminShell title="Quản lý lời chúc" subtitle={`${wishes.length} lời chúc đã nhận`}>
    {loading ? <div className="admin-empty">Đang tải lời chúc...</div> : loadError ? <div className="admin-empty">{loadError}</div> : wishes.length === 0 ? <div className="admin-empty">Chưa có lời chúc nào.</div> : <div className="admin-list">
      {wishes.map(wish => <article className="admin-card" key={wish.id}><div><strong>{wish.name}</strong><time>{wish.date || 'Không rõ thời gian'}</time></div><p>{wish.message}</p><button className="danger-button" type="button" onClick={() => deleteWish(wish)}>Xóa lời chúc</button></article>)}
    </div>}
  </AdminShell>;
}

function RsvpAdmin() {
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    migrateLocalWeddingData().then(getSharedRsvps).then(setResponses).catch(() => setLoadError('Không tải được dữ liệu dùng chung.')).finally(() => setLoading(false));
  }, []);
  const attending = responses.filter(response => response.attendance === 'yes');
  const absent = responses.filter(response => response.attendance === 'no');
  const guestTotal = attending.reduce((total, response) => total + response.guests, 0);
  async function deleteRsvp(response) {
    if (!window.confirm(`Xóa xác nhận của ${response.name}?`)) return;
    await deleteSharedRsvp(response.id);
    setResponses(current => current.filter(item => item.id !== response.id));
  }
  return <AdminShell title="Danh sách xác nhận" subtitle={`${responses.length} phản hồi đã nhận`}>
    <section className="admin-stats"><div><strong>{attending.length}</strong><span>Sẽ tham gia</span></div><div><strong>{guestTotal}</strong><span>Tổng số người</span></div><div><strong>{absent.length}</strong><span>Không tham gia</span></div></section>
    {loading ? <div className="admin-empty">Đang tải xác nhận...</div> : loadError ? <div className="admin-empty">{loadError}</div> : responses.length === 0 ? <div className="admin-empty">Chưa có ai gửi xác nhận.</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Khách mời</th><th>Xác nhận</th><th>Phía</th><th>Số người</th><th>Thời gian</th><th></th></tr></thead><tbody>{[...responses].reverse().map(response => <tr key={response.id}><td>{response.name}</td><td><span className={`status-pill status-pill--${response.attendance}`}>{response.attendance === 'yes' ? 'Tham gia' : 'Không tham gia'}</span></td><td>{response.side || '—'}</td><td>{response.guests || '—'}</td><td>{response.date || '—'}</td><td><button className="danger-button" type="button" onClick={() => deleteRsvp(response)}>Xóa</button></td></tr>)}</tbody></table></div>}
  </AdminShell>;
}

function Invitation() {
  const audio = useRef(null);
  const host = useRef(null);
  const modal = useRef(null);
  const timers = useRef([]);
  const [playing, setPlaying] = useState(false);
  const [opened, setOpened] = useState(false);
  const [openingPhase, setOpeningPhase] = useState('idle');
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const [attendance, setAttendance] = useState('yes');
  const [autoScrolling, setAutoScrolling] = useState(false);

  function toggleMusic() {
    const player = audio.current;
    if (player.paused) player.play().catch(() => setPlaying(false));
    else player.pause();
  }
  function enter() {
    if (openingPhase !== 'idle') return;
    setOpeningPhase('opening');
    if (musicConfig.autoplay) audio.current.play().catch(() => setPlaying(false));
    timers.current.push(window.setTimeout(() => setOpeningPhase('away'), 520));
    timers.current.push(window.setTimeout(() => {
      setOpened(true);
      setOpeningPhase('done');
      setAutoScrolling(true);
      window.scrollTo(0, 0);
    }, 1320));
  }
  function open(nextMode) {
    setMode(nextMode);
    setStatus('');
    modal.current.showModal();
  }

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  useEffect(() => {
    document.body.style.overflow = opened ? '' : 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [opened]);
  useEffect(() => {
    if (!opened || !autoScrolling) return;
    let frame = 0;
    let previousTime = 0;
    let startedAt = 0;
    function scrollPage(time) {
      if (!startedAt) startedAt = time;
      const scroller = document.scrollingElement || document.documentElement;
      const maxScroll = scroller.scrollHeight - window.innerHeight;

      // Chờ hiệu ứng mở thiệp và ảnh ổn định rồi mới bắt đầu cuộn.
      if (time - startedAt >= 700 && maxScroll > 0) {
        const elapsed = previousTime ? Math.min(time - previousTime, 50) : 0;
        scroller.scrollTop = Math.min(maxScroll, scroller.scrollTop + elapsed * 0.07);
        if (scroller.scrollTop >= maxScroll - 2) {
          setAutoScrolling(false);
          return;
        }
      }
      previousTime = time;
      frame = window.requestAnimationFrame(scrollPage);
    }
    frame = window.requestAnimationFrame(scrollPage);
    return () => window.cancelAnimationFrame(frame);
  }, [opened, autoScrolling]);

  useEffect(() => {
    if (!opened || !autoScrolling) return;
    const pauseAutoScroll = event => {
      if (event.target instanceof Element && event.target.closest('.auto-scroll-v5')) return;
      setAutoScrolling(false);
    };
    const pauseFromKeyboard = event => {
      if (event.target instanceof Element && event.target.closest('.auto-scroll-v5')) return;
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
        setAutoScrolling(false);
      }
    };
    window.addEventListener('wheel', pauseAutoScroll, {passive: true});
    window.addEventListener('touchstart', pauseAutoScroll, {passive: true});
    window.addEventListener('pointerdown', pauseAutoScroll, {passive: true});
    window.addEventListener('keydown', pauseFromKeyboard);
    return () => {
      window.removeEventListener('wheel', pauseAutoScroll);
      window.removeEventListener('touchstart', pauseAutoScroll);
      window.removeEventListener('pointerdown', pauseAutoScroll);
      window.removeEventListener('keydown', pauseFromKeyboard);
    };
  }, [opened, autoScrolling]);

  useEffect(() => {
    const element = host.current;
    const dialogs = element.querySelectorAll('dialog');
    const gift = dialogs[0];
    const gallery = dialogs[dialogs.length - 1];
    gift?.querySelectorAll('[data-account]').forEach((card, index) => {
      const account = giftAccounts[index];
      if (!account) return;
      const image = card.querySelector('img');
      const placeholder = card.querySelector('.qr-placeholder');
      if (account.qr) { image.src = account.qr; image.hidden = false; placeholder.hidden = true; }
      card.querySelector('.bank').textContent = account.bank || 'Chưa cập nhật';
      card.querySelector('.number').textContent = account.number;
      card.querySelector('.owner').textContent = account.owner;
      card.querySelector('[data-save]').disabled = !account.qr;
    });
    element.querySelectorAll('button').forEach(button => {
      if (button.textContent.trim() === '🪄' || /gợi ý|AI/i.test(button.title || '')) button.remove();
    });
    element.querySelectorAll('.calendar-day').forEach(day => {
      day.classList.toggle('heart-day', /^(26|27)$/.test(day.textContent.trim()));
    });
    element.querySelectorAll('h3').forEach(name => {
      if (/^(Nguyễn Văn Tuyển|Hoàng Thị Hoài)$/.test(name.textContent.trim())) {
        name.classList.add('ceremony-name-v7');
      }
    });
    element.querySelectorAll('span').forEach(name => {
      if (/^(Văn Tuyển|Hoàng Hoài)$/.test(name.textContent.trim())) {
        name.classList.add('hero-name-v7');
      }
    });
    const mapSources = [
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d650.9829557828963!2d106.04272682352476!3d21.03867292388125!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135a7007b6b38d3%3A0x9ce3c0fa9250a12d!2zTlZIIFREUCBMxaluZyBLaMOq!5e1!3m2!1svi!2s!4v1797048413012!5m2!1svi!2s',
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d969.3253026023312!2d106.01436753549088!3d21.06203191926617!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135a727a1f2ebcf%3A0xdfe956779df852d8!2zQ2jDuWEgVGhhbmggTMawxqFuZw!5e1!3m2!1svi!2s!4v1797053904045!5m2!1svi!2s',
    ];
    mapSources.forEach((source, index) => {
      const container = element.querySelector(`[data-map="${index}"]`);
      if (!container) return;
      const iframe = document.createElement('iframe');
      iframe.src = source;
      iframe.title = index === 0 ? 'Bản đồ nhà trai' : 'Bản đồ nhà gái';
      iframe.width = '600';
      iframe.height = '450';
      iframe.style.border = '0';
      iframe.loading = 'lazy';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      container.replaceChildren(iframe);
    });

    const thumbs = [...(gallery?.querySelectorAll('img[alt^="Thumbnail"]') || [])];
    let galleryIndex = 0;
    function showImage(nextIndex) {
      if (!gallery || thumbs.length === 0) return;
      galleryIndex = (nextIndex + thumbs.length) % thumbs.length;
      const image = gallery.querySelector('img[alt^="Ảnh cưới"]');
      image.src = thumbs[galleryIndex].src;
      image.alt = `Ảnh cưới ${galleryIndex + 1}`;
      const counter = [...gallery.querySelectorAll('div')].find(node => node.children.length === 0 && /^\d+ \/ \d+$/.test(node.textContent.trim()));
      if (counter) counter.textContent = `${galleryIndex + 1} / ${thumbs.length}`;
      if (!gallery.open) gallery.showModal();
      thumbs.forEach((thumb, index) => {
        const button = thumb.closest('button');
        button.setAttribute('aria-current', String(index === galleryIndex));
        button.classList.toggle('selected-thumb', index === galleryIndex);
        button.style.opacity = index === galleryIndex ? '1' : '.65';
      });
      thumbs[galleryIndex].closest('button').scrollIntoView({block: 'nearest', inline: 'center', behavior: 'smooth'});
    }

    const form = element.querySelector('[data-landing-screenshot-id="invite-guestbook"] form');
    const list = form?.nextElementSibling;
    function renderWish(wish, prepend = false) {
      if (!list) return;
      const card = document.createElement('div');
      card.className = 'wish-card';
      const head = document.createElement('div');
      const author = document.createElement('strong');
      author.textContent = wish.name;
      const time = document.createElement('small');
      time.textContent = wish.date;
      head.append(author, time);
      const message = document.createElement('p');
      message.textContent = wish.message;
      card.append(head, message);
      list[prepend ? 'prepend' : 'append'](card);
    }
    async function refreshWishes() {
      if (!list) return;
      await migrateLocalWeddingData();
      const wishes = await getSharedWishes();
      list.replaceChildren();
      [...wishes].reverse().forEach(wish => renderWish(wish));
    }
    refreshWishes().catch(() => {
      if (list) list.textContent = 'Chưa tải được lời chúc. Vui lòng thử lại sau.';
    });

    function handleClick(event) {
      const target = event.target;
      const tile = target.closest('.group');
      const photo = target.closest('img[alt^="Wedding photo"]') || tile?.querySelector('img[alt^="Wedding photo"]');
      if (photo) return showImage(Number(photo.alt.split(' ').pop()) - 1);
      const thumb = target.closest('button')?.querySelector('img[alt^="Thumbnail"]');
      if (thumb) return showImage(Number(thumb.alt.split(' ').pop()) - 1);
      if (target.closest('[data-calendar]')) { event.preventDefault(); open('calendar'); return; }
      const button = target.closest('button');
      if (!button) return;
      const text = button.textContent.trim();
      if (button.hasAttribute('data-close')) return gift?.close();
      if (button.hasAttribute('data-save')) {
        const image = button.closest('[data-account]').querySelector('img');
        if (!image.hidden) { const link = document.createElement('a'); link.href = image.src; link.download = 'qr'; link.click(); }
        return;
      }
      if (text.includes('XÁC NHẬN THAM DỰ')) open('rsvp');
      else if (text.includes('Nhấn để mở')) gift?.showModal();
      else if (text === '‹') showImage(galleryIndex - 1);
      else if (text === '›') showImage(galleryIndex + 1);
      else if (button.getAttribute('aria-label') === 'Close lightbox') gallery?.close();
    }
    async function handleSubmit(event) {
      if (event.target !== form) return;
      event.preventDefault();
      const name = form.querySelector('input').value.trim();
      const message = form.querySelector('textarea').value.trim();
      if (!name || !message) return;
      try {
        const wish = await createSharedWish({name, message});
        renderWish(wish, true);
        form.reset();
        open('thanks');
      } catch {
        open('data-error');
      }
    }
    function handleKey(event) {
      if (!gallery?.open) return;
      if (event.key === 'ArrowLeft') showImage(galleryIndex - 1);
      if (event.key === 'ArrowRight') showImage(galleryIndex + 1);
    }
    element.addEventListener('click', handleClick);
    element.addEventListener('submit', handleSubmit);
    gallery?.addEventListener('keydown', handleKey);
    return () => {
      element.removeEventListener('click', handleClick);
      element.removeEventListener('submit', handleSubmit);
      gallery?.removeEventListener('keydown', handleKey);
    };
  }, []);

  function calendar(day, ceremony) {
    const date = `202612${day}`;
    const params = new URLSearchParams({action: 'TEMPLATE', text: `${ceremony ? 'Lễ thành hôn' : 'Tiệc cưới'} – ${names}`, dates: ceremony ? `${date}T050000Z/${date}T070000Z` : `${date}T080000Z/${date}T100000Z`, ctz: 'Asia/Ho_Chi_Minh', location: ceremony ? addresses[0] : addresses.join(' / ')});
    return `https://calendar.google.com/calendar/render?${params}`;
  }

  return <>
    <div className={`clone-root ${opened ? 'invite-opened' : ''}`} ref={host} inert={!opened ? '' : undefined}><article>{sections.map((html, index) => <div key={index} dangerouslySetInnerHTML={{__html: html}}/>)}</article></div>
    <audio ref={audio} src={musicConfig.src} loop preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}/>
    {opened && <button className="auto-scroll-v5" type="button" onClick={() => setAutoScrolling(value => !value)} aria-label={autoScrolling ? 'Tạm dừng tự cuộn' : 'Tiếp tục tự cuộn'}><span>{autoScrolling ? 'Ⅱ' : '▶'}</span>{autoScrolling ? 'Tạm dừng' : 'Tự cuộn'}</button>}
    {opened && <button className={`music-v4 ${playing ? 'is-playing' : ''}`} onClick={toggleMusic} aria-label={playing ? 'Tắt nhạc' : 'Bật nhạc'} title={playing ? 'Tắt nhạc' : 'Bật nhạc'}>♫<span>{playing ? 'Ⅱ' : '▶'}</span></button>}
    {!opened && <OpeningCover phase={openingPhase} onOpen={enter}/>} 
    <dialog ref={modal} className="v3-modal" onClick={event => { if (event.target === modal.current) modal.current.close(); }}><div className="v3-panel"><button className="close-x" aria-label="Đóng" onClick={() => modal.current.close()}>×</button>
      {mode === 'rsvp' && <><h2>Xác nhận tham dự</h2><p>Văn Tuyển & Hoàng Hoài</p><form onSubmit={async event => {
        event.preventDefault();
        try {
          const response = await createSharedRsvp(Object.fromEntries(new FormData(event.currentTarget)));
          setStatus(response.attendance === 'yes' ? 'Cảm ơn bạn! Hẹn gặp bạn trong ngày vui của chúng mình.' : 'Cảm ơn bạn đã gửi phản hồi cho chúng mình.');
          event.currentTarget.reset();
          setAttendance('yes');
        } catch {
          setStatus(response.attendance === 'yes' ? 'Cảm ơn bạn! Hẹn gặp bạn trong ngày vui của chúng mình.' : 'Cảm ơn bạn đã gửi phản hồi cho chúng mình.');
        }
      }}><label>Họ và tên<input name="name" required placeholder="Nhập tên của bạn"/></label><label>Bạn sẽ tham dự chứ?<select name="attendance" value={attendance} onChange={event => setAttendance(event.target.value)}><option value="yes">Có, mình sẽ tham dự</option><option value="no">Rất tiếc, mình không thể tham dự</option></select></label>{attendance === 'yes' && <><label>Bạn là khách của<select name="side"><option>Nhà trai</option><option>Nhà gái</option></select></label><label>Số người tham dự<input name="guests" type="number" min="1" defaultValue="1" required/></label></>}<button className="primary">Gửi xác nhận</button><p role="status">{status}</p></form></>}
      {mode === 'thanks' && <><h2>♡ Cảm ơn bạn!</h2><p>Lời chúc đã được gửi tới cô dâu chú rể.</p><button className="primary" onClick={() => modal.current.close()}>Đóng</button></>}
      {mode === 'data-error' && <><h2>Chưa gửi được</h2><p>Không kết nối được dữ liệu dùng chung. Bạn vui lòng thử lại.</p><button className="primary" onClick={() => modal.current.close()}>Đóng</button></>}
      {mode === 'calendar' && <><h2>Thêm vào lịch</h2><a className="suggestion" target="_blank" rel="noreferrer" href={calendar(26, false)}>Tiệc cưới · 15:00, 26/12/2026</a><a className="suggestion" target="_blank" rel="noreferrer" href={calendar(27, true)}>Lễ thành hôn · 12:00, 27/12/2026</a></>}
    </div></dialog>
  </>;
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/quan-ly/loi-chuc') return <WishesAdmin/>;
  if (path === '/quan-ly/xac-nhan') return <RsvpAdmin/>;
  return <Invitation/>;
}

createRoot(document.getElementById('root')).render(<App/>);
