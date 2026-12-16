import { Fragment } from 'react';
import type { Chat } from './conversationView';
import { Carousel } from '@/site/conversation/Carousel';

export function Transcript(story: Chat['transcript']) {
  const { desktop, chatRef } = story;
  const renderMessage = (m: (typeof story.messages)[number], mIndex: number) => (
    <Fragment key={mIndex}>
      <div data-vt-fit="1" onClick={story.bubbleTap} style={m.bubble}>
        <span aria-hidden="true" style={m.bg} />
        <span style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{m.who} </span>
        {m.img && <span aria-hidden="true" style={m.imgStyle} />}
        <span className="sc-interp">{m.text}</span>
        {m.hasReact && (
          <>
            <span style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              {' ('}
              {m.reactLabel})
            </span>
            <span aria-hidden="true" style={m.reactStyle}>
              <span
                style={{
                  position: 'absolute', inset: '0', borderRadius: '50%', background: 'var(--react-bg, var(--bubble))',
                  boxShadow: '0 0 0 2px var(--react-ring, var(--bg))', display: 'flex', alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {m.rHeart && (
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <defs>
                      <linearGradient id="vtHeart" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#FFB3DA" />
                        <stop offset="1" stopColor="#F45DAE" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M12 20.6l-1.3-1.2C5.8 15 2.6 12.1 2.6 8.5 2.6 5.6 4.9 3.4 7.7 3.4c1.6 0 3.2.8 4.3 2 1.1-1.2 2.7-2 4.3-2 2.8 0 5.1 2.2 5.1 5.1 0 3.6-3.2 6.5-8.1 10.9L12 20.6z"
                      fill="url(#vtHeart)" />
                    <ellipse cx="8" cy="7.6" rx="2.2" ry="1.3" fill="#FFFFFF" opacity="0.55" transform="rotate(-30 8 7.6)" />
                  </svg>
                )}
                {m.rLike && (
                  <svg width="19" height="19" viewBox="0 0 24 24">
                    <defs>
                      <linearGradient id="vtLike" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#FFC56A" />
                        <stop offset="1" stopColor="#FF8A1E" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M2.8 10.6h2.9v9.6H2.8z M7.4 20.2V10.4l4.4-6.9c1-.3 2.4.4 2.2 2.2l-.6 3.8h5.4c1.5 0 2.5 1.4 2.1 2.8l-1.9 6.3c-.4 1.3-1.5 1.6-2.8 1.6H7.4z"
                      fill="url(#vtLike)" stroke="url(#vtLike)" strokeWidth="1.6" strokeLinejoin="round" />
                  </svg>
                )}
                {m.rBang && (
                  <svg width="20" height="20" viewBox="0 0 24 24">
                    <defs>
                      <linearGradient id="vtBang" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#FF9A8B" />
                        <stop offset="1" stopColor="#FF3B4E" />
                      </linearGradient>
                    </defs>
                    <g fill="url(#vtBang)" transform="translate(3 0) skewX(-8)">
                      <rect x="4.6" y="2" width="4.6" height="13.5" rx="2.3" />
                      <circle cx="6.9" cy="19.6" r="2.4" />
                      <rect x="12.4" y="2" width="4.6" height="13.5" rx="2.3" />
                      <circle cx="14.7" cy="19.6" r="2.4" />
                    </g>
                  </svg>
                )}
                {m.rHaha && (
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <defs>
                      <linearGradient id="vtHaha" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#8FDBFF" />
                        <stop offset="1" stopColor="#1A9BFF" />
                      </linearGradient>
                    </defs>
                    <g fontFamily="SF Pro Display, -apple-system, sans-serif" fontWeight="900" fontSize="11.5" textAnchor="middle"
                      fill="url(#vtHaha)" letterSpacing="-0.4">
                      <text x="12" y="11">
                        HA
                      </text>
                      <text x="12" y="22">
                        HA
                      </text>
                    </g>
                  </svg>
                )}
              </span>
            </span>
          </>
        )}
      </div>
    </Fragment>
  );
  return (
    <div ref={chatRef} onScroll={story.onChatScroll} role="region" aria-label="Conversation preview" tabIndex={0}
      style={{
        WebkitMaskImage: story.chatMask, maskImage: story.chatMask, flex: '1 1 0', minHeight: '0', overflowY: 'auto', overflowX: 'hidden',
        overscrollBehavior: 'contain', scrollbarWidth: 'thin', scrollbarColor: 'var(--line) transparent', outline: 'none',
        padding: desktop ? '130px 16px 124px' : story.chatPad, scrollPaddingBlock: desktop ? '130px 124px' : `${story.chatPadTop} 130px`,
      }}>
      <div
        style={{
          width: '100%', maxWidth: desktop ? '800px' : '100%', margin: '0 auto', display: 'flex', flexDirection: 'column',
          alignItems: 'flex-start', gap: '0',
        }}>
        <div data-vt-fit="1" onClick={story.bubbleTap} style={story.welcomeBubble}>
          <span aria-hidden="true" style={story.welcomeBg} />
          <span style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            {story.title}
            {': '}
          </span>
          <span className="sc-interp">{story.welcomePre}</span>
        </div>
        {story.preMessages.map(renderMessage)}
        {story.carousel.hasBriefing && <Carousel {...story.carousel} />}
        {story.messages.map(renderMessage)}
        {story.typing && (
          <div data-vt-typing="1" role="status" aria-label={story.typingLabel} style={story.typing.bubble}>
            <span aria-hidden="true" style={story.typing.bg} />
            <span aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: '5px', height: '22px', padding: '0 2px' }}>
              {['', ' .2s', ' .4s'].map(delay => (
                <span key={delay} style={{
                  width: '8px', height: '8px', borderRadius: '50%', background: 'var(--muted)',
                  animation: 'vtType 1.25s ease-in-out' + delay + ' infinite',
                }} />
              ))}
            </span>
          </div>
        )}
        {story.hasReplies && (
          <div data-vt-replies={story.replyKey} role="group" aria-label="Suggested replies"
            style={{
              alignSelf: 'flex-end', maxWidth: 'min(90%, 560px)', marginTop: '16px', display: 'flex', flexWrap: 'wrap',
              justifyContent: 'flex-end', gap: '8px',
            }}>
            {story.replies.map((r, rIndex) => (
              <Fragment key={rIndex}>
                <button type="button" onClick={r.pick} data-vt-go={r.goBounce} data-vt-primary={r.isGo}
                  className="vt-hover-bright vt-press-chip vt-focus-ring" style={r.style}>
                  {r.text}
                  {r.isGo && (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  )}
                </button>
              </Fragment>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
