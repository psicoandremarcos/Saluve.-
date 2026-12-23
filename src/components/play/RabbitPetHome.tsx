import { RABBIT_WORLD_CONFIG } from '../../lib/rabbitHabitatCatalog';
import { FoxPetHome, type FoxPetHomeProps } from './FoxPetHome';

export type RabbitPetHomeProps = Omit<FoxPetHomeProps, 'config'>;

/**
 * Casa e Jardim completos do Coelho Saltitante.
 * Reutiliza o motor compartilhado de ambientes/cuidados com rig anatômico,
 * catálogos, cenários, sons e persistência 100% isolados (`saluve:rabbit_habitat:*`).
 */
export function RabbitPetHome(props: RabbitPetHomeProps) {
  return <FoxPetHome {...props} config={RABBIT_WORLD_CONFIG} />;
}
