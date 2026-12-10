import React from "react";
import { useSelector } from "react-redux";
import {useRouteMatch} from 'react-router-dom';
import { Savanna } from '../../../utils/Savanna';

const NotebooksIntro = () => {
    const notebooks = useSelector(state => state.entities.notebooks);
    const match = useRouteMatch();
    let notebook = notebooks[match.params.notebookId];
    let notebookName = "";
    if(notebook) {
        notebookName = notebook.name;
    }
    return (
        <div className="notebooksIntro">
                <Savanna time="day" birds narrow className="savanna--daylight" />
                <Savanna time="night" narrow className="savanna--tongula" />
                <h1 className="notebooksIntro__h1">{notebookName}</h1>
                <p className="notebooksIntro__subtitle">Select a note from the left to start editing</p>
        </div>
    );
}

export default NotebooksIntro;
