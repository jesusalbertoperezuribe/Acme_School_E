import {
  obtenerEstudiantes,
  buscarEstudiantePorId,
  guardarEstudiante,
  eliminarEstudiante
} from '../storage.js';

// R2: Componente web para que docentes y administrativos gestionen estudiantes
class VistaEstudiantes extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.modoEdicion = false;
    this.temporizadorMensaje = null;
    this.mensajeFeedback = null;
  }

  connectedCallback() {
    this.render();
  }

  // R2: Limpiar temporizador activo si el componente sale de pantalla
  disconnectedCallback() {
    if (this.temporizadorMensaje !== null) {
      clearTimeout(this.temporizadorMensaje);
      this.temporizadorMensaje = null;
    }
  }

  // R2: Evitar caracteres HTML peligrosos al mostrar datos en la tabla
  escaparHtml(texto) {
    return String(texto || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // R2: Calcular fecha máxima permitida
  obtenerFechaHoy() {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  // R2: Mostrar un mensaje temporal de éxito o error en el formulario
  mostrarMensaje(texto, tipo = 'exito') {
    if (this.temporizadorMensaje !== null) {
      clearTimeout(this.temporizadorMensaje);
      this.temporizadorMensaje = null;
    }

    this.mensajeFeedback = { texto, tipo };
    const caja = this.shadowRoot.getElementById('mensaje-estado');

    if (caja) {
      caja.textContent = texto;
      caja.className = `mensaje-estado ${tipo}`;
      caja.style.display = 'block';
    }

    this.temporizadorMensaje = setTimeout(() => {
      this.mensajeFeedback = null;
      const cajaActual = this.shadowRoot.getElementById('mensaje-estado');
      if (cajaActual) {
        cajaActual.style.display = 'none';
      }
      this.temporizadorMensaje = null;
    }, 3500);
  }

  render() {
    const estudiantes = obtenerEstudiantes();
    const fechaHoy = this.obtenerFechaHoy();

    this.shadowRoot.innerHTML = `
      <style>
        *, *::before, *::after {
          box-sizing: border-box;
        }

        :host {
          display: block;
          animation: aparecer 0.25s ease;
        }

        @keyframes aparecer {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        h2 {
          color: #3E2210;
          font-family: Georgia, 'Times New Roman', serif;
          font-weight: 700;
          font-size: 1.7rem;
          text-align: center;
          margin-bottom: 1.4rem;
          letter-spacing: 0.02em;
        }

        h2::after {
          content: "";
          display: block;
          width: 90px;
          height: 3px;
          margin: 8px auto 0;
          background: linear-gradient(90deg, transparent, #C59B27, transparent);
        }

        .contenedor-dos-columnas {
          display: grid;
          grid-template-columns: 360px 1fr;
          gap: 24px;
          align-items: start;
        }

        @media (max-width: 880px) {
          .contenedor-dos-columnas {
            grid-template-columns: 1fr;
          }
        }

        /* Tarjetas estilo Oxford Library sobre pergamino */
        .q-card {
          background-color: #FDFBF2;
          border: 1px solid rgba(197, 155, 39, 0.45);
          border-radius: 6px;
          box-shadow: var(--q-shadow-2, 0 2px 8px rgba(43, 20, 8, 0.16));
          overflow: hidden;
        }

        .q-card-header {
          background: linear-gradient(180deg, #5C371E 0%, #3E2210 100%);
          border-bottom: 2px solid #C59B27;
          padding: 14px 20px;
          font-family: Georgia, 'Times New Roman', serif;
          font-size: 1.05rem;
          font-weight: 700;
          color: #F3E5AB;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
        }

        .contador-badge {
          background-color: rgba(197, 155, 39, 0.2);
          border: 1px solid #C59B27;
          color: #FDFBF2;
          font-family: inherit;
          font-size: 0.78rem;
          font-weight: 600;
          padding: 2px 10px;
          border-radius: 999px;
        }

        .q-card-body {
          padding: 20px;
        }

        #form-estudiante {
          width: 100%;
          max-width: 320px;
          margin: 0 auto;
        }

        .campo {
          margin-bottom: 14px;
        }

        label {
          display: block;
          font-size: 0.82rem;
          font-weight: 600;
          color: #3E2210;
          margin-bottom: 5px;
        }

        .etiqueta-opcional {
          font-weight: 400;
          color: #8C5A1B;
          font-size: 0.76rem;
        }

        input, select {
          width: 100%;
          font-family: inherit;
          padding: 10px 12px;
          border: 1px solid rgba(62, 34, 16, 0.28);
          border-radius: 4px;
          font-size: 0.92rem;
          background-color: #FFFDF6;
          color: #2B1408;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        input:focus, select:focus {
          outline: none;
          border-color: #C59B27;
          box-shadow: inset 0 0 0 1px #C59B27;
        }

        input:disabled {
          background-color: #F0E9D6;
          color: rgba(43, 20, 8, 0.6);
          cursor: not-allowed;
        }

        .mensaje-estado {
          display: none;
          padding: 10px 12px;
          border-radius: 4px;
          font-size: 0.84rem;
          font-weight: 500;
          margin-bottom: 14px;
          border-left: 4px solid transparent;
        }

        .mensaje-estado.exito {
          display: block;
          background-color: #E7F3E8;
          color: #153417;
          border-left-color: #1E4620;
        }

        .mensaje-estado.error {
          display: block;
          background-color: #FBE9EB;
          color: #4A0E17;
          border-left-color: #631622;
        }

        .botones-form {
          display: flex;
          gap: 8px;
          margin-top: 18px;
        }

        /* Botones estilo lomo de libro Oxford Library */
        .btn-lomo {
          position: relative;
          overflow: hidden;
          font-family: inherit;
          text-transform: uppercase;
          font-weight: 600;
          letter-spacing: 0.05em;
          padding: 10px 14px 11px;
          border: 1px solid rgba(243, 229, 171, 0.7);
          border-bottom: 4px solid rgba(22, 12, 7, 0.78);
          border-radius: 8px 8px 3px 3px;
          cursor: pointer;
          font-size: 0.8rem;
          color: #FDFBF2;
          box-shadow: inset 0 1px 0 rgba(255, 244, 204, 0.28), 0 2px 4px rgba(0, 0, 0, 0.25);
          transition: transform 0.2s ease, filter 0.2s ease;
        }

        .btn-lomo::before {
          content: "";
          position: absolute;
          left: 6px;
          right: 6px;
          top: 4px;
          height: 2px;
          border-radius: 2px;
          background: rgba(243, 229, 171, 0.72);
          pointer-events: none;
        }

        .btn-lomo:hover {
          transform: translateY(-2px);
          filter: brightness(1.12);
        }

        .btn-guardar {
          background: linear-gradient(90deg, rgba(0, 0, 0, 0.16), transparent 18%, transparent 82%, rgba(0, 0, 0, 0.14)), linear-gradient(180deg, #274a72, #1B325F);
          flex: 1;
        }

        .btn-cancelar {
          background: linear-gradient(90deg, rgba(0, 0, 0, 0.16), transparent 18%, transparent 82%, rgba(0, 0, 0, 0.14)), linear-gradient(180deg, #6e4526, #3E2210);
          display: none;
        }

        /* Tabla de estudiantes sobre pergamino */
        .tabla-responsive {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.88rem;
          color: #2B1408;
        }

        th, td {
          padding: 12px 14px;
          text-align: left;
          border-bottom: 1px solid rgba(62, 34, 16, 0.14);
        }

        th {
          background-color: #F7F2E4;
          font-weight: 700;
          font-size: 0.78rem;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #3E2210;
        }

        tbody tr:hover {
          background-color: rgba(197, 155, 39, 0.1);
        }

        .q-badge {
          display: inline-block;
          padding: 3px 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 600;
          background-color: #F7F2E4;
          border: 1px solid rgba(197, 155, 39, 0.55);
          color: #3E2210;
        }

        .acciones {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .btn-mini {
          padding: 6px 10px 7px;
          font-size: 0.72rem;
        }

        .btn-editar {
          background: linear-gradient(90deg, rgba(0, 0, 0, 0.14), transparent 18%, transparent 82%, rgba(0, 0, 0, 0.12)), linear-gradient(180deg, #C59B27, #8C5A1B);
          color: #FFFDF6;
        }

        .btn-eliminar {
          background: linear-gradient(90deg, rgba(0, 0, 0, 0.16), transparent 18%, transparent 82%, rgba(0, 0, 0, 0.14)), linear-gradient(180deg, #8b3034, #631622);
          color: #FDFBF2;
        }

        .fila-vacia {
          text-align: center;
          padding: 28px 16px;
          color: #8C5A1B;
          font-style: italic;
        }

        @media (max-width: 480px) {
          .q-card-body {
            padding: 16px;
          }

          th, td {
            padding: 10px;
            font-size: 0.82rem;
          }
        }
      </style>

      <h2>Gestión de Estudiantes</h2>

      <div class="contenedor-dos-columnas">
        <div class="q-card">
          <div class="q-card-header" id="titulo-form">Registrar Estudiante</div>
          <div class="q-card-body">
            <div id="mensaje-estado" class="mensaje-estado ${this.mensajeFeedback ? this.mensajeFeedback.tipo : ''}" role="alert">
              ${this.mensajeFeedback ? this.escaparHtml(this.mensajeFeedback.texto) : ''}
            </div>

            <form id="form-estudiante">
              <!-- R1: Identificación del estudiante -->
              <div class="campo">
                <label for="identificacion">Número de identificación</label>
                <input type="text" id="identificacion" placeholder="Ej: 1098765432" required>
              </div>

              <!-- R1: Nombre completo del estudiante -->
              <div class="campo">
                <label for="nombre">Nombre completo</label>
                <input type="text" id="nombre" placeholder="Ej: María Fernanda Gómez" required>
              </div>

              <!-- R1: Correo electrónico del estudiante -->
              <div class="campo">
                <label for="email">Email</label>
                <input type="email" id="email" placeholder="Ej: estudiante@correo.com" required>
              </div>

              <!-- R1: Género (opcional) -->
              <div class="campo">
                <label for="genero">Género <span class="etiqueta-opcional">(opcional)</span></label>
                <select id="genero">
                  <option value="">No especificado</option>
                  <option value="Femenino">Femenino</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Otro">Otro</option>
                  <option value="Prefiero no decir">Prefiero no decir</option>
                </select>
              </div>

              <!-- R1: Fecha de nacimiento -->
              <div class="campo">
                <label for="fechaNacimiento">Fecha de nacimiento</label>
                <input type="date" id="fechaNacimiento" max="${fechaHoy}" required>
              </div>

              <div class="botones-form">
                <button type="submit" class="btn-lomo btn-guardar" id="btn-submit">Guardar</button>
                <button type="button" class="btn-lomo btn-cancelar" id="btn-cancelar">Cancelar</button>
              </div>
            </form>
          </div>
        </div>

        <div class="q-card">
          <div class="q-card-header">
            <span>Estudiantes Registrados</span>
            <span class="contador-badge">Total: ${estudiantes.length}</span>
          </div>
          <div class="tabla-responsive">
            <table>
              <thead>
                <tr>
                  <th>Identificación</th>
                  <th>Nombre completo</th>
                  <th>Email</th>
                  <th>Género</th>
                  <th>Fecha de nacimiento</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                ${estudiantes.length === 0 ? `
                  <tr>
                    <td colspan="6" class="fila-vacia">No hay estudiantes registrados todavía.</td>
                  </tr>
                ` : estudiantes.map(est => `
                  <tr>
                    <td><strong>${this.escaparHtml(est.identificacion)}</strong></td>
                    <td>${this.escaparHtml(est.nombre)}</td>
                    <td>${this.escaparHtml(est.email)}</td>
                    <td>
                      <span class="q-badge">${est.genero !== '' && est.genero ? this.escaparHtml(est.genero) : 'No especificado'}</span>
                    </td>
                    <td>${this.escaparHtml(est.fechaNacimiento)}</td>
                    <td class="acciones">
                      <button type="button" class="btn-lomo btn-mini btn-editar" data-id="${this.escaparHtml(est.identificacion)}">Editar</button>
                      <button type="button" class="btn-lomo btn-mini btn-eliminar" data-id="${this.escaparHtml(est.identificacion)}">Eliminar</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    if (this.mensajeFeedback !== null) {
      const caja = this.shadowRoot.getElementById('mensaje-estado');
      if (caja) {
        caja.style.display = 'block';
      }
    }

    this.configurarEventos();
  }

  configurarEventos() {
    const form = this.shadowRoot.getElementById('form-estudiante');
    const inputId = this.shadowRoot.getElementById('identificacion');
    const inputNombre = this.shadowRoot.getElementById('nombre');
    const inputEmail = this.shadowRoot.getElementById('email');
    const selectGenero = this.shadowRoot.getElementById('genero');
    const inputFecha = this.shadowRoot.getElementById('fechaNacimiento');
    const tituloForm = this.shadowRoot.getElementById('titulo-form');
    const btnSubmit = this.shadowRoot.getElementById('btn-submit');
    const btnCancelar = this.shadowRoot.getElementById('btn-cancelar');

    // R2: Crear o actualizar estudiante al enviar el formulario
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const identificacion = inputId.value.trim();
      const nombre = inputNombre.value.trim();
      const email = inputEmail.value.trim();
      const genero = selectGenero.value.trim();
      const fechaNacimiento = inputFecha.value;

      if (identificacion === '' || nombre === '' || email === '' || fechaNacimiento === '') {
        this.mostrarMensaje('Completa todos los campos obligatorios del estudiante.', 'error');
        return;
      }

      // Validar que la fecha de nacimiento tenga un año válido usando Number()
      const partesFecha = fechaNacimiento.split('-');
      const anioNacimiento = Number(partesFecha[0]);
      const anioActual = new Date().getFullYear();

      if (Number.isNaN(anioNacimiento) || anioNacimiento < 1900 || anioNacimiento > anioActual || fechaNacimiento > this.obtenerFechaHoy()) {
        this.mostrarMensaje('Ingresa una fecha de nacimiento válida.', 'error');
        return;
      }

      // Evitar duplicados cuando se está creando un estudiante nuevo
      if (!this.modoEdicion && buscarEstudiantePorId(identificacion) !== null) {
        this.mostrarMensaje(`Ya existe un estudiante registrado con la identificación ${identificacion}.`, 'error');
        return;
      }

      const estudiante = {
        identificacion,
        nombre,
        email,
        genero,
        fechaNacimiento
      };

      const estabaEditando = this.modoEdicion;
      guardarEstudiante(estudiante);
      this.modoEdicion = false;
      this.mensajeFeedback = {
        texto: estabaEditando ? 'Estudiante actualizado correctamente.' : 'Estudiante registrado correctamente.',
        tipo: 'exito'
      };
      this.render();
      this.mostrarMensaje(this.mensajeFeedback.texto, 'exito');
    });

    // R2: Cancelar edición y volver al modo de registro
    btnCancelar.addEventListener('click', () => {
      this.modoEdicion = false;
      this.mensajeFeedback = null;
      this.render();
    });

    // R2: Cargar los datos del estudiante en el formulario para actualizarlo
    this.shadowRoot.querySelectorAll('.btn-editar').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const estudiante = buscarEstudiantePorId(id);
        if (estudiante === null) return;

        inputId.value = estudiante.identificacion;
        inputId.disabled = true;
        inputNombre.value = estudiante.nombre;
        inputEmail.value = estudiante.email;
        selectGenero.value = estudiante.genero || '';
        inputFecha.value = estudiante.fechaNacimiento;

        tituloForm.textContent = 'Actualizar Estudiante';
        btnSubmit.textContent = 'Actualizar';
        btnCancelar.style.display = 'inline-block';
        this.modoEdicion = true;
      });
    });

    // R2: Eliminar estudiante con confirmación previa
    this.shadowRoot.querySelectorAll('.btn-eliminar').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (confirm(`¿Seguro que deseas eliminar al estudiante con identificación ${id}?`)) {
          eliminarEstudiante(id);
          this.modoEdicion = false;
          this.render();
          this.mostrarMensaje('Estudiante eliminado correctamente.', 'exito');
        }
      });
    });
  }
}

customElements.define('vista-estudiantes', VistaEstudiantes);
