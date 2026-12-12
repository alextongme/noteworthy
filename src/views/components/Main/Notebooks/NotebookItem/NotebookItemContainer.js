import { connect } from 'react-redux';
import NotebookItem from './NotebookItem';
import { editNotebookId } from '../../../../../state/actions/dropdown';
import { setNotebookCover } from '../../../../../state/actions/notebook';

const mapStateToProps = (state, ownProps) => {
    return {
        users: state.entities.users,
    }
}

const mapDispatchToProps = (dispatch) => {
    return {
        editNotebookId: (notebookId) => dispatch(editNotebookId(notebookId)),
        setNotebookCover: (notebookId, cover) => dispatch(setNotebookCover(notebookId, cover)),
    }
};

export default connect(mapStateToProps, mapDispatchToProps)(NotebookItem)