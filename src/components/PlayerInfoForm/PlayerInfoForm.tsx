import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Field, ErrorMessage } from 'formik';
import { PlayerFormValues } from '../../schemas/playerFormSchema';
import { Position } from '../../types/positions';
import { CustomSelect } from '../CustomSelect/CustomSelect';
import { Cloudinary } from '../Cloudinary/Cloudinary';
import { PlayerImage } from '../../types';
import { toast } from 'react-toastify';
import { FiX } from 'react-icons/fi';
import { PresentationVideoField } from '../PresentationVideoField/PresentationVideoField';
import './_playerInfoForm.scss';

type PlayerInfoFormProps = {
    formData: PlayerFormValues;
    setFieldValue: (field: string, value: unknown) => void;
    setRemovedImages: React.Dispatch<React.SetStateAction<PlayerImage[]>>;
    setRemovePresentationVideo: React.Dispatch<React.SetStateAction<boolean>>;
};

function PendingImagePreview({ file, index }: { file: File; index: number }) {
    const previewUrl = useMemo(() => URL.createObjectURL(file), [file]);

    useEffect(() => () => URL.revokeObjectURL(previewUrl), [previewUrl]);

    return <Image src={previewUrl} alt={`Imagen ${index + 1}`} className="preview-img" width={96} height={96} unoptimized />;
}

export const PlayerInfoForm = ({ formData, setFieldValue, setRemovedImages, setRemovePresentationVideo }: PlayerInfoFormProps) => {
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);

    const handleImageUpload = (image: PlayerImage | File) => {
        if (image instanceof File) {
            // Si es un archivo, lo añadimos al array de imágenes
            const updatedImages = [...(formData.images || []), image];
            setFieldValue("images", updatedImages);
        } else {
            // Si es una imagen de PlayerImage
            const updatedImages = [...(formData.images || []), image];
            setFieldValue("images", updatedImages);
            // Establecer la imagen seleccionada como la principal
            setSelectedImageIndex(updatedImages.length - 1); // La última imagen que subí
        }
    };

    const handleRemoveImage = (index: number) => {
        const updatedImages = [...(formData.images || [])];
        const [deletedImage] = updatedImages.splice(index, 1);

        if (!(deletedImage instanceof File)) {
            setRemovedImages(prev => [...prev, deletedImage]);
        }

        setFieldValue("images", updatedImages);
        setSelectedImageIndex(0);
        toast.info("Imagen eliminada de la lista. Se guardará el cambio al enviar el formulario.");
    };

    return (
        <div className="playerInfoForm">
            <section className="playerMediaField">
                <div className="fieldHeading"><strong>Fotos</strong><span>{formData.images?.length ?? 0}/5</span></div>
                <Cloudinary
                    onUpload={handleImageUpload}
                    preImage={
                        Array.isArray(formData.images) &&
                            formData.images[selectedImageIndex] && !(formData.images[selectedImageIndex] instanceof File)
                            ? formData.images[selectedImageIndex]
                            : undefined
                    }
                    pendingFile={
                        Array.isArray(formData.images) &&
                            formData.images[selectedImageIndex] instanceof File
                            ? formData.images[selectedImageIndex]
                            : undefined
                    }
                />
                <ErrorMessage name="images" component="p" className="error" />
                {Array.isArray(formData.images) && formData.images.length > 0 && (
                    <div className="images-preview">
                        {formData.images.map((img, index) => (
                            <div key={index} className={`image-wrapper ${index === selectedImageIndex ? "active" : ""}`} onClick={() => setSelectedImageIndex(index)}>
                                <button type="button" className="remove-btn" aria-label={`Eliminar imagen ${index + 1}`} title="Eliminar imagen" onClick={(event) => { event.stopPropagation(); handleRemoveImage(index); }}><FiX /></button>
                                {img instanceof File
                                    ? <PendingImagePreview file={img} index={index} />
                                    : <Image src={img.url} alt={`Imagen ${index + 1}`} className="preview-img" width={96} height={96} />}
                            </div>
                        ))}
                    </div>
                )}
                <PresentationVideoField
                    value={formData.presentationVideo ?? null}
                    onChange={(video) => {
                        setFieldValue('presentationVideo', video);
                        setRemovePresentationVideo(false);
                    }}
                    onRemove={() => {
                        setFieldValue('presentationVideo', null);
                        setRemovePresentationVideo(true);
                    }}
                />
                <ErrorMessage name="presentationVideo" component="p" className="error" />
            </section>

            <section className="playerFieldsGrid">
                <label className="wideField">Nombre completo
                    <Field type="text" name="name" placeholder="Nombre y apellido" />
                    <ErrorMessage name="name" component="p" className="error" />
                </label>
                <label>Número
                    <Field type="number" name="number" placeholder="5" min={1} max={99} />
                    <ErrorMessage name="number" component="p" className="error" />
                </label>
                <label>Fecha de nacimiento
                    <Field type="date" name="birthDate" />
                    <ErrorMessage name="birthDate" component="p" className="error" />
                </label>
                <label>País
                    <Field type="text" name="country" placeholder="Argentina" />
                    <ErrorMessage name="country" component="p" className="error" />
                </label>
                <label>Altura
                    <div className="inputSuffix"><Field type="number" name="height" step="0.01" placeholder="1.80" /><span>m</span></div>
                    <ErrorMessage name="height" component="p" className="error" />
                </label>
                <label className="wideField">Posición
                    <Field name="position">
                        {({ field }: { field: { value: string } }) => (
                            <CustomSelect type={Position} selectedValue={field.value || ''} handleChange={(event: React.ChangeEvent<HTMLSelectElement>) => setFieldValue('position', event.target.value)} name="position" disabledOptions={['Admin']} />
                        )}
                    </Field>
                    <ErrorMessage name="position" component="p" className="error" />
                </label>
                <label className="wideField">Descripción
                    <Field as="textarea" name="description" rows={4} placeholder="Perfil breve del integrante" />
                    <ErrorMessage name="description" component="p" className="error" />
                </label>
            </section>
        </div>
    );
};
