import { useState } from 'react';
import { IconSet } from '../IconSet';
import { DownloadIcon } from '../Icons';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { hasPosts } from '../../content/writing/hasPosts';

export default function Home() {
  useDocumentTitle('Kenechukwu Ajufo — Frontend Engineer');
  const [showSocials, setShowSocials] = useState(false);

  const handleGetInTouchClick = () => {
    setShowSocials(!showSocials);
  };

  return (
    <div className="md:max-w-[420px] m-6 md:m-20 text-neutral-500 font-[380] mt-[50px]">
      <h1 className="text-neutral-700 font-semibold pb-6">kenechukwu ajufo</h1>

      <p className="leading-[25px] pb-4 text-neutral-500">
        Frontend Engineer based in Dublin, Ireland.
      </p>

      <p className="leading-[25px] pb-4 text-neutral-500 w-11/12">
        I specialise in building clean, thoughtful web interfaces with React and
        TypeScript. I currently work at{' '}
        <a
          aria-label="Poppulo"
          href="https://poppulo.com/"
          className="text-neutral-900 border-b hover:text-neutral-500"
        >
          Poppulo
        </a>
        , working on their digital signage platform. Before that, I built
        features for a cloud-based CRM at{' '}
        <a
          aria-label="bxp software"
          href="https://www.bxpsoftware.com/"
          className="text-neutral-900 border-b hover:text-neutral-500"
        >
          bxp software
        </a>
        .
      </p>

      <div className="mt-4">
        <p className="leading-[25px] pb-4 text-neutral-500 w-11/12">
          Take a look at my{' '}
          <Link
            aria-label="work experience"
            to="/work"
            className="text-green-800 underline hover:text-green-700"
          >
            work experience
          </Link>
          {', some recent '}
          <Link
            aria-label="my personal projects"
            to="/projects"
            className="text-green-800 underline hover:text-green-700"
          >
            projects
          </Link>
          {hasPosts && (
            <>
              {', my '}
              <Link
                aria-label="my writing"
                to="/writing"
                className="text-green-800 underline hover:text-green-700"
              >
                writing
              </Link>
            </>
          )}
          {', or a little more '}
          <Link
            aria-label="about me"
            to="/about"
            className="text-green-800 underline hover:text-green-700"
          >
            about me
          </Link>
          {". Or if you're bored, play "}
          <a
            aria-label="eMatchi Game"
            href="https://ematchi.kenechukwu.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-900 underline hover:text-neutral-500"
          >
            eMatchi
          </a>
          {' or draw something in '}
          <a
            aria-label="Retrace paint app"
            href="https://retrace.kenechukwu.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-900 underline hover:text-neutral-500"
          >
            Retrace
          </a>
          .
        </p>

        <p className="leading-[25px] pb-4 text-neutral-500 w-11/12">
          Outside of work I'm open to freelance projects and contributing to
          open source — feel free to{' '}
          <button
            type="button"
            onClick={handleGetInTouchClick}
            aria-expanded={showSocials}
            className="underline cursor-pointer hover:text-neutral-900"
          >
            get in touch
          </button>
          .
        </p>
        <a
          href="/kenechukwu-ajufo-cv.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
        >
          <span>download cv</span>
          <DownloadIcon size={14} />
        </a>

        {showSocials && <IconSet />}
      </div>
    </div>
  );
}
