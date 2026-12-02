import React, { useEffect, useRef, useState } from 'react';
import { Box, IconButton } from '@mui/material';
import { MOBILE_BORDER } from './mobileChromeSx';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalStripProps {
  children: React.ReactNode;
  className?: string;
  sx?: object;
}

export const HorizontalStrip: React.FC<HorizontalStripProps> = ({
  children,
  className = '',
  sx,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const updateScrollState = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [children]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || !dragState.current.active) return;
    const x = e.pageX - el.offsetLeft;
    const walk = x - dragState.current.startX;
    if (Math.abs(walk) > 4) {
      dragState.current.moved = true;
    }
    el.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const stopDrag = () => {
    dragState.current.active = false;
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragState.current.moved) {
      e.stopPropagation();
      e.preventDefault();
      dragState.current.moved = false;
    }
  };

  const nudge = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 150, behavior: 'smooth' });
  };

  const nudgeBtnSx = {
    position: 'absolute',
    zIndex: 10,
    width: 28,
    height: 36,
    borderRadius: '8px',
    bgcolor: (t: { palette: { mode: string } }) =>
      t.palette.mode === 'dark' ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.95)',
    border: 1,
    borderColor: MOBILE_BORDER,
    boxShadow: 1,
    color: 'text.primary',
  } as const;

  return (
    <Box className={className} sx={{ position: 'relative', display: 'flex', alignItems: 'center', ...sx }}>
      {canScrollLeft && (
        <IconButton
          type="button"
          onClick={() => nudge(-1)}
          aria-label="Scroll options left"
          sx={{ ...nudgeBtnSx, left: 0 }}
        >
          <ChevronLeft style={{ width: 16, height: 16 }} />
        </IconButton>
      )}

      <Box
        ref={scrollRef}
        onScroll={updateScrollState}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        onClickCapture={handleClickCapture}
        className="thin-scrollbar"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          overflowX: 'auto',
          pb: 0.75,
          width: '100%',
          cursor: 'grab',
          userSelect: 'none',
          '&:active': { cursor: 'grabbing' },
        }}
      >
        {children}
      </Box>

      {canScrollRight && (
        <IconButton
          type="button"
          onClick={() => nudge(1)}
          aria-label="Scroll options right"
          sx={{ ...nudgeBtnSx, right: 0 }}
        >
          <ChevronRight style={{ width: 16, height: 16 }} />
        </IconButton>
      )}
    </Box>
  );
};
