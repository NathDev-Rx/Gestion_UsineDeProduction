package ci.esatic.fabricore.tableau;

import ci.esatic.fabricore.ateliers.Atelier;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Lecture seule, toujours limitée à un atelier. */
interface TableauRepository extends Repository<Atelier, String> {
    interface Jour {
        LocalDate getJour();
        long getLots();
        long getUnites();
        long getIncidents();
        long getMinutesArret();
    }

    interface Machines {
        long getEnService();
        long getTotal();
    }

    interface Evenement {
        String getReference();
        LocalDate getDate();
        String getCible();
        String getDetail();
        int getDuree();
        String getStatut();
    }

    /** Une ligne par jour, y compris les jours sans activité. */
    @Query(nativeQuery = true, value = """
            with lot as (
                select l.id_lot, l.date_production, l.quantite
                from lot_production l join ligne_fabrication f on f.num_ligne = l.num_ligne
                where f.num_atelier = :atelier)
            select cast(j as date) as jour,
                   (select count(*) from lot where date_production = cast(j as date)) as lots,
                   (select coalesce(sum(quantite), 0) from lot where date_production = cast(j as date)) as unites,
                   (select count(*) from incident join lot using (id_lot)
                    where date_declaration = cast(j as date)) as incidents,
                   (select coalesce(sum(temps_arret), 0) from incident join lot using (id_lot)
                    where date_declaration = cast(j as date)) as "minutesArret"
            from generate_series(cast(:debut as timestamp), cast(:fin as timestamp), interval '1 day') j
            order by j""")
    List<Jour> jours(String atelier, LocalDate debut, LocalDate fin);

    @Query(nativeQuery = true, value = """
            select count(*) filter (where m.etat = 'EN_SERVICE') as "enService", count(*) as total
            from machine m join ligne_fabrication f on f.num_ligne = m.num_ligne
            where f.num_atelier = :atelier""")
    Machines machines(String atelier);

    /** Derniers incidents et maintenances commencées, du plus récent au plus ancien. */
    @Query(nativeQuery = true, value = """
            select reference, date, cible, detail, duree, statut from (
                select i.num_incident as reference, i.date_declaration as date, cast(null as time) as heure,
                       l.id_lot || ' (' || l.num_ligne || ')' as cible,
                       i.code_type || coalesce(' • ' || i.observations, '') as detail,
                       i.temps_arret as duree, i.statut
                from incident i
                join lot_production l on l.id_lot = i.id_lot
                join ligne_fabrication f on f.num_ligne = l.num_ligne
                where f.num_atelier = :atelier
                union all
                select m.id_maintenance, m.date_debut, m.heure_debut, k.id_machine || ' ' || k.designation,
                       coalesce((select string_agg(c.qte_consommee || ' × ' || c.ref_piece, ', ' order by c.ref_piece)
                                 from consommation c where c.id_maintenance = m.id_maintenance), 'Aucune pièce'),
                       m.duree,
                       case when m.date_debut + m.heure_debut + m.duree * interval '1 minute' > :instant
                            then 'EN_COURS' else 'CLOTUREE' end
                from maintenance m
                join machine k on k.id_machine = m.id_machine
                join ligne_fabrication f on f.num_ligne = k.num_ligne
                where f.num_atelier = :atelier and m.date_debut + m.heure_debut <= :instant) e
            order by date desc, heure desc nulls first, length(reference) desc, reference desc
            limit 6""")
    List<Evenement> journal(String atelier, LocalDateTime instant);
}
