import { useEffect, useMemo, useRef } from 'react';
import { youtubeEmbed, youtubeThumb } from '../../services/shorts.js';

// Ek video. Pehle sirf thumbnail + Play button; player tab load hota hai jab user Play dabaye.
// Page par ek waqt mein ek hi video chalta hai (active), is liye page tez rehta hai.
// autoplayInView: card screen par (60% se zyada) aate hi chalne lagta hai, jaate hi ruk jata hai.
// Awaaz: agar user page par pehle click/tap kar chuka hai (jaise "Shorts Study" dabana) to video awaaz ke saath chalti hai.
// Browser bina click ke awaaz wali autoplay rokta hai (jaise seedha /shorts refresh karna), tab mute chalti hai aur player ke button se awaaz on hoti hai.
export default function ShortCard({ video, active, onPlay, onDelete, onApprove, autoplayInView = false, children }) {
  const isYoutube = video.source === 'youtube';
  const ref = useRef(null);
  const videoRef = useRef(null);
  // active hone ke waqt ek dafa tay hota hai (beech mein badle to player dobara load na ho)
  const sound = useMemo(() => !autoplayInView || (active && navigator.userActivation?.hasBeenActive === true), [autoplayInView, active]);

  useEffect(() => {
    const el = videoRef.current;
    if (!active || !el || !sound) return;
    // awaaz ke saath chalne se roka gaya to mute kar ke chala do
    el.play()?.catch(() => {
      el.muted = true;
      el.play()?.catch(() => {});
    });
  }, [active, sound]);

  useEffect(() => {
    if (!autoplayInView || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.6) onPlay(video.id);
        else if (entry.intersectionRatio < 0.3 && active) onPlay(null);
      },
      { threshold: [0, 0.3, 0.6] }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [autoplayInView, active, onPlay, video.id]);

  return (
    <article className="short-card" ref={ref}>
      <div className="short-frame">
        {active ? (
          isYoutube ? (
            <iframe
              src={youtubeEmbed(video.youtubeId, !sound)}
              title={video.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <video ref={videoRef} src={video.streamUrl} controls autoPlay muted={!sound} loop={autoplayInView} playsInline preload="metadata" />
          )
        ) : (
          <button type="button" className="short-play" onClick={() => onPlay(video.id)} aria-label={`Play ${video.title}`}>
            {isYoutube ? <img src={youtubeThumb(video.youtubeId)} alt="" loading="lazy" /> : <span className="short-upload-bg" aria-hidden="true" />}
            <span className="short-play-icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
        )}
      </div>

      <div className="short-meta">
        <h2 className="short-title">{video.title}</h2>
        {video.description && <p className="short-desc">{video.description}</p>}
        <p className="short-by">
          Uploaded by {video.uploaderName}
          {video.status === 'pending' && <span className="badge text-bg-warning ms-2">Waiting for approval</span>}
          {video.status === 'rejected' && <span className="badge text-bg-danger ms-2">Rejected</span>}
        </p>
        {video.status === 'rejected' && video.rejectReason && <p className="short-desc">Reason: {video.rejectReason}</p>}
        {(onApprove || (onDelete && video.canDelete)) && (
          <div className="short-actions">
            {onApprove && video.status === 'pending' && (
              <button type="button" className="btn btn-success btn-sm" onClick={() => onApprove(video.id)}>
                Approve
              </button>
            )}
            {onDelete && video.canDelete && (
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => onDelete(video)}>
                Delete
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </article>
  );
}
