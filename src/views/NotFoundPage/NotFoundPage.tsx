import Link from 'next/link'
import Image from 'next/image'
import './_notFoundPage.scss'

export const NotFoundPage = () => {
    return (
        <div className="notFoundPageWrapper">
            <h1 className="notFoundPageTitle">404</h1>
            <h2 className="notFoundPageSubtitle">Página no encontrada</h2>
            <p className="notFoundPageText">Lo sentimos, la página que estás buscando no existe.</p>
            <Link href="/" className="notFoundPageLink">Volver a la página principal</Link>
            <Image src="/escudoDelLemareFC.png" alt="Escudo del Lemare FC" className="notFoundPageLogo" width={500} height={500} />
            <p className="notFoundPageText">Desarrollado por Ignacio Tosini</p>
        </div>
    )
}
