import Link from 'next/link';
import Image from 'next/image';
import { memo } from 'react';
import './_youtubeSubmenu.scss';

type SubmenuProps = {
    urls: string[];
};

export const YoutubeSubmenu = memo(({ urls }: SubmenuProps) => {
    const imageUrls = [
        {
            image: '/santiagoTosiniYT.webp',
            alt: 'Santiago Tosini',
        },
        {
            image: '/lucaNivioYT.webp',
            alt: 'Luca Nivio',
        },
    ];

    return (
        <div className="youtubeSubmenuWrapper">
            <div className="youtubeSubmenu">
                {imageUrls.map((imageUrl, index) => (
                    <Link key={index} href={urls[index]} target="_blank" className="submenuItem">
                        <Image src={imageUrl.image} alt={imageUrl.alt} width={48} height={48} />
                    </Link>
                ))}
            </div>
        </div>
    );
});

YoutubeSubmenu.displayName = 'YoutubeSubmenu';
