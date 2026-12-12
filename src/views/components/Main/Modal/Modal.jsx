import React from 'react';
import { connect } from "react-redux";
import { closeModal } from '../../../../state/actions/modal';
import NotebookCreateContainer from '../Notebooks/NotebookForm/CreateFormContainer';
import NotebookEditContainer from '../Notebooks/NotebookForm/EditFormContainer';
import NoteMove from '../Notes/NoteMove/NoteMove';
import Tags from '../Tags/Tags'

const Modal = ({modal, closeModal}) => {
    // Escape closes an open modal, as clicking outside it does.
    React.useEffect(() => {
      if (!modal) return undefined;
      const closeOnEscape = (event) => {
        if (event.key === 'Escape') closeModal();
      };
      document.addEventListener('keydown', closeOnEscape);
      return () => document.removeEventListener('keydown', closeOnEscape);
    }, [modal, closeModal]);

    if (!modal) {
      return null;
    }

    let component;

    switch (modal) {
      case 'Open tags':
        component = <Tags />
        break;
      case 'Move note':
        component = <NoteMove />;
        break;
      case 'Create notebook':
        component = <NotebookCreateContainer />;
        break;
      case 'Edit notebook':
        component = <NotebookEditContainer />;
        break;
      default:
        return null;
    }

    return (
      <div className="modal__background" onClick={closeModal}>

        <section className="modal__child" role="dialog" aria-modal="true" aria-label={modal} onClick={(e) => {
            return (e.stopPropagation());
            } }>
          { component }
        </section>
      </div>
    );
  }

const mapStateToProps = (state, ownProps) => {
    return {
        modal: state.ui.modal,
    };
};
  
const mapDispatchToProps = (dispatch) => {
    return {
        closeModal: () => dispatch(closeModal())
    };
};

export default connect(mapStateToProps, mapDispatchToProps)(Modal);