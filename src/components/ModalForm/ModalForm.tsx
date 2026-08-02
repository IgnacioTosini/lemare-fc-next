import { useMemo, useState } from "react";
import { Formik, Form } from "formik";
import { toast } from "react-toastify";
import { usePlayerContext } from "../../context/playerStore";
import { createPlayerFormValidator, PlayerFormValues } from "../../schemas/playerFormSchema";
import { PlayerInfoForm } from "../PlayerInfoForm/PlayerInfoForm";
import { SocialMediaForm } from "../SocialMediaForm/SocialMediaForm";
import { createPlayerAction, updatePlayerAction } from "../../actions/playerActions";
import { discardPlayerMediaUploadsAction } from "../../actions/playerMediaActions";
import { Position } from "../../types/positions";
import { Player, PlayerImage, PlayerInput } from "../../types";
import { publishSiteDataChange } from "../../lib/siteDataSync";
import { uploadPlayerMediaFile } from "../../lib/cloudinaryBrowserUpload";
import type { DirectPlayerMediaUpload } from "../../types/playerMediaUpload";
import { FiSave, FiUserPlus, FiX } from "react-icons/fi";
import "./_modalForm.scss";

type ModalFormProps = {
    player?: Player;
    onClose: () => void;
};

export const ModalForm = ({ player, onClose }: ModalFormProps) => {
    const { players, isLoading, setIsLoading, handleUpsertPlayer } = usePlayerContext();
    const [removedImages, setRemovedImages] = useState<PlayerImage[]>([]);
    const [removePresentationVideo, setRemovePresentationVideo] = useState(false);
    const validateForm = useMemo(() => createPlayerFormValidator(players, player?.id), [player?.id, players]);

    const getInitialValues = (): PlayerFormValues => {
        if (player) {
            return {
                id: player.id,
                name: player.name,
                images: player.images,
                presentationVideo: player.presentationVideo,
                number: player.number ?? 1,
                birthDate: player.birthDate ?? '',
                country: player.country ?? '',
                height: player.height ?? 1.75,
                position: player.position ?? Position.DEFENSOR,
                description: player.description ?? '',
                socialMedia: player.socialMedia,
                active: player.active,
            };
        }
        return {
            name: "",
            images: [],
            presentationVideo: null,
            number: 1,
            birthDate: `${new Date().getFullYear() - 20}-01-01`,
            country: "",
            height: 1.75,
            position: Position.DEFENSOR,
            description: "",
            socialMedia: [],
            active: true,
            id: undefined,
        };
    };

    const handleSubmit = async (
        values: PlayerFormValues,
        { resetForm }: { resetForm: () => void }
    ) => {
        setIsLoading(true);
        const stagedImages: DirectPlayerMediaUpload[] = [];
        let stagedVideo: DirectPlayerMediaUpload | null = null;
        let saveStarted = false;
        try {
            const payload: PlayerInput = {
                name: values.name,
                number: values.number,
                birthDate: values.birthDate,
                country: values.country,
                height: values.height,
                position: values.position,
                description: values.description || null,
                active: values.active ?? true,
                socialMedia: (values.socialMedia ?? []).map(({ typeOfSocialMedia, url }) => ({
                    typeOfSocialMedia,
                    url,
                })),
            };

            const formData = new FormData();
            formData.set('player', JSON.stringify(payload));
            const imageFiles = (values.images ?? []).filter((image): image is File => image instanceof File);
            for (const image of imageFiles) {
                stagedImages.push(await uploadPlayerMediaFile(image, 'image'));
            }
            formData.set('uploadedImages', JSON.stringify(stagedImages));
            formData.set('imagesToRemove', JSON.stringify(removedImages.map((image) => image.id)));
            if (values.presentationVideo instanceof File) {
                stagedVideo = await uploadPlayerMediaFile(values.presentationVideo, 'video');
                formData.set('uploadedVideo', JSON.stringify(stagedVideo));
            }
            formData.set('removePresentationVideo', String(removePresentationVideo));

            saveStarted = true;
            const result = player
                ? await updatePlayerAction(player.id, formData)
                : await createPlayerAction(formData);

            if (!result.success) {
                toast.error(result.error);
                return;
            }

            handleUpsertPlayer(result.data);
            toast.success(player ? "Jugador actualizado correctamente." : "Jugador agregado correctamente.");
            if (!player) resetForm();

            onClose();
            publishSiteDataChange('players');
        } catch (err) {
            console.error(err);
            if (!saveStarted) {
                await discardPlayerMediaUploadsAction({ images: stagedImages, video: stagedVideo });
            }
            toast.error("Ocurrió un error al guardar los datos.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="modal" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
            <section className="modalContent" role="dialog" aria-modal="true" aria-labelledby="player-form-title">
                <header className="playerModalHeader">
                    <div className="playerModalTitle">
                        <span><FiUserPlus /></span>
                        <div>
                            <p>Gestión del plantel</p>
                            <h2 id="player-form-title">{player ? 'Editar jugador o staff' : 'Nuevo jugador o staff'}</h2>
                        </div>
                    </div>
                    <button type="button" className="close" onClick={onClose} aria-label="Cerrar" title="Cerrar"><FiX /></button>
                </header>

                <Formik
                    initialValues={getInitialValues()}
                    validate={validateForm}
                    onSubmit={handleSubmit}
                    enableReinitialize
                >
                    {({ values, setFieldValue }) => (
                        <Form>
                            <div className="playerFormBody">
                                <section className="playerFormSection">
                                    <header><span>01</span><div><h3>Información personal</h3><p>Datos principales e imágenes</p></div></header>
                                    <PlayerInfoForm formData={values} setFieldValue={setFieldValue} setRemovedImages={setRemovedImages} setRemovePresentationVideo={setRemovePresentationVideo} />
                                </section>

                                <section className="playerFormSection">
                                    <header><span>02</span><div><h3>Redes sociales</h3><p>Perfiles públicos del integrante</p></div></header>
                                    <SocialMediaForm formData={values} setFieldValue={setFieldValue} />
                                </section>
                            </div>

                            <footer className="buttonContainer">
                                <button type="button" className="cancelButton" onClick={onClose}>Cancelar</button>
                                <button type="submit" className="saveButton" disabled={isLoading}><FiSave />{isLoading ? "Guardando..." : "Guardar cambios"}</button>
                            </footer>
                        </Form>
                    )}
                </Formik>
            </section>
        </div>
    );
};
