import { ImageResponse } from 'next/og';

export const size = {
  width: 128,
  height: 128,
};

export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '128px',
          height: '128px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0D1B2A',
          borderRadius: '28px',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '24px',
            top: '20px',
            width: '28px',
            height: '28px',
            borderRadius: '999px',
            background: '#C41E3A',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '24px',
            top: '46px',
            width: '24px',
            height: '54px',
            borderRadius: '12px',
            background: '#C41E3A',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '60px',
            top: '36px',
            width: '56px',
            height: '56px',
            borderTop: '14px solid #fff',
            borderLeft: '14px solid transparent',
            borderRight: '14px solid transparent',
            borderBottom: '0 solid transparent',
            transform: 'skewX(-12deg)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '70px',
            top: '72px',
            width: '30px',
            height: '10px',
            background: '#fff',
            borderRadius: '999px',
          }}
        />
      </div>
    ),
    size,
  );
}
