import GlobalStyles from "@mui/material/GlobalStyles";
import * as React from "react";

export const AppMainStyle = (
  <GlobalStyles
    styles={(theme) => ({
      ":root": {
        "--color-primary": theme.palette.primary.main,
        "--color-secondary": theme.palette.secondary.main,
        "--text-primary": theme.palette.text.primary,
        "--bg-white": theme.palette.white,
        "--grey-0": theme.palette.grey[0],
        "--grey-50": theme.palette.grey[50],
        "--grey-100": theme.palette.grey[100],
        "--grey-200": theme.palette.grey[200],
        "--grey-300": theme.palette.grey[300],
        "--grey-400": theme.palette.grey[400],
        "--grey-500": theme.palette.grey[500],
        "--grey-600": theme.palette.grey[600],
        "--grey-700": theme.palette.grey[700],
        "--grey-800": theme.palette.grey[800],
        "--grey-900": theme.palette.grey[900],
        "--bluegrey-100": theme.palette.bluegrey[100],
        "--bluegrey-200": theme.palette.bluegrey[200],
        "--bluegrey-300": theme.palette.bluegrey[300],
        "--bluegrey-400": theme.palette.bluegrey[400],
        "--bluegrey-500": theme.palette.bluegrey[500],
        "--bluegrey-600": theme.palette.bluegrey[600],
        "--bluegrey-700": theme.palette.bluegrey[700],
        "--bluegrey-800": theme.palette.bluegrey[800],
        "--bluegrey-900": theme.palette.bluegrey[900],
        "--primary-50": theme.palette.primary[50],
        "--primary-100": theme.palette.primary[100],
        "--primary-200": theme.palette.primary[200],
        "--primary-300": theme.palette.primary[300],
        "--primary-400": theme.palette.primary[400],
        "--primary-500": theme.palette.primary[500],
        "--primary-600": theme.palette.primary[600],
        "--primary-700": theme.palette.primary[700],
        "--primary-800": theme.palette.primary[800],
        "--primary-900": theme.palette.primary[900],        
        "--secondary-50": theme.palette.secondary[50],
        "--secondary-100": theme.palette.secondary[100],
        "--secondary-200": theme.palette.secondary[200],
        "--secondary-300": theme.palette.secondary[300],
        "--secondary-400": theme.palette.secondary[400],
        "--secondary-500": theme.palette.secondary[500],
        "--secondary-600": theme.palette.secondary[600],
        "--secondary-700": theme.palette.secondary[700],
        "--secondary-800": theme.palette.secondary[800],
        "--secondary-900": theme.palette.secondary[900],
        "--warning-50": theme.palette.warning[50],
        "--warning-100": theme.palette.warning[100],
        "--warning-200": theme.palette.warning[200],
        "--warning-300": theme.palette.warning[300],
        "--warning-400": theme.palette.warning[400],
        "--warning-500": theme.palette.warning[500],
        "--warning-600": theme.palette.warning[600],
        "--warning-700": theme.palette.warning[700],
        "--warning-800": theme.palette.warning[800],
        "--warning-900": theme.palette.warning[900],
        "--success-50": theme.palette.success[50],
        "--success-100": theme.palette.success[100],
        "--success-200": theme.palette.success[200],
        "--success-300": theme.palette.success[300],
        "--success-400": theme.palette.success[400],
        "--success-500": theme.palette.success[500],
        "--success-600": theme.palette.success[600],
        "--success-700": theme.palette.success[700],
        "--success-800": theme.palette.success[800],
        "--success-900": theme.palette.success[900],
        "--error-50": theme.palette.error[50],
        "--error-100": theme.palette.error[100],
        "--error-200": theme.palette.error[200],
        "--error-300": theme.palette.error[300],
        "--error-400": theme.palette.error[400],
        "--error-500": theme.palette.error[500],
        "--error-600": theme.palette.error[600],
        "--error-700": theme.palette.error[700],
        "--error-800": theme.palette.error[800],
        "--error-900": theme.palette.error[900],
        "--info-50": theme.palette.info[50],
        "--info-100": theme.palette.info[100],
        "--info-200": theme.palette.info[200],
        "--info-300": theme.palette.info[300],
        "--info-400": theme.palette.info[400],
        "--info-500": theme.palette.info[500],
        "--info-600": theme.palette.info[600],
        "--info-700": theme.palette.info[700],
        "--info-800": theme.palette.info[800],
        "--info-900": theme.palette.info[900],
        "--headerHeight": "50px",
        "--PageToolbarHeight": "55px",
        "--footerHeight": "32px",
      },
      ".app-header": {
        minHeight: "var(--headerHeight)",
        width: "100%",
        position: "fixed",
        zIndex: 100,
      },
      ".app-header .MuiToolbar-root": {
        minHeight: "var(--headerHeight)",
        padding: "0 16px",
        background: "#fff",
      },
      ".leftSidebar .MuiPaper-root": {
        backgroundColor: "var(--bg-white)",
        color: "#FFFFFF",
        width: 64,
        top: "var(--headerHeight)",
        height: "calc(100vh - var(--headerHeight))",
        zIndex: 99,
        // overflow: 'hidden',
        overflow: "auto",
      },
      "@media screen and (max-width:600px)": {
        ".leftSidebar .MuiPaper-root": {
          width: "0",
        },
        ".popover-menu": {
          display: "none",
        },
      },
      ".mainleft-menu>.MuiCollapse-root": {
        backgroundColor: "#fff",
        // border: 'solid 1px red',
        position: "absolute",
        top: 0,
        left: "100%",
      },
      ".mainleft-menu .MuiListItem-root .MuiListItemIcon-root": {
        minWidth: "30px",
        marginRight: "16px",
        justifyContent: "center",
      },
      // '.mainleft-menu ul ul.MuiList-root li a, .popover-menu ul ul.MuiList-root li a': {
      //   paddingLeft: '42px'
      // },
      ".open .mainleft-menu>.MuiCollapse-root": {
        position: "static",
      },
      ".open .leftSidebar .MuiPaper-root": {
        width: 240,
      },
      ".main-layout": {
        paddingLeft: 64,
      },
      ".open .main-layout": {
        paddingLeft: 240,
      },
      ".popover-menu .MuiPopover-paper .MuiListItemIcon-root": {
        display: "none",
      },
      ".popover-menu .MuiPopover-paper .MuiListItemText-root": {
        marginRight: "20px",
      },
      ".popover-menu .MuiPopover-paper": {
        overflowY: "visible",
        overflowX: "visible",
        border: "1px solid rgb(240, 240, 240)",
        boxShadow: "rgb(0 0 0 / 8%) 0px 1px 4px",
        width: "240px",
      },
      ".popover-menu .MuiPopover-paper:before": {
        content: '""',
        position: " absolute",
        width: "10px",
        height: "10px",
        borderLeft: "1px solid rgb(240, 240, 240)",
        borderBottom: " 1px solid rgb(240, 240, 240)",
        left: "-6px",
        top: "20px",
        background: " #fff",
        transform: " translateY(-50%) rotate(45deg)",
      },
      ".DataGFullScreen-wrap": {
        height: "calc(100vh - var(--PageToolbarHeight) - var(--footerHeight) - 50px)",
        width: "100%",
        background: "var(--bg-white)",
      },
      ".MuiDataGrid-root .datagrid-toolbar": {
        padding: "8px 16px",
        borderBottom: "solid 1px var(--bluegrey-500)",
      },
      ".MuiDataGrid-root .head-datagrid-toolbar": {
        padding: "12px 16px",
      },
      ".datagrid-toolbar .toolbar-right": {
        marginLeft: "auto",
        display: "flex",
        gap: "8px",
        alignItems: "center",
        justifyContent: "end",
      },
      ".fullScreenGrid .datagrid-toolbar .app-pagetitle, .datagrid-PageToolbar .app-pagetitle":
        {
          color: theme.palette.grey[900],
          fontSize: "18px",
          fontWeight: "600",
          marginRight: "16px",
          minHeight: "40px",
          alignItems: "center",
          display: "flex",
        },
      // X7 put aria-label on the TextField; X8 trigger button also has it — target class.
      ".fullScreenGrid .datagrid-toolbar .DataGrid-SearchBar": {
        width: "100%",
        maxWidth: "250px",
        [theme.breakpoints.only("md")]: {
          maxWidth: "200px",
        },
        [theme.breakpoints.down("sm")]: {
          maxWidth: "100%",
          marginLeft: 0,
        },
      },
      '.fullScreenGrid .datagrid-toolbar .QsearchBox .DataGrid-SearchBar': {
        maxWidth: "100%",
      },
      ".fullScreenGrid .datagrid-toolbar .DataGrid-SearchBar .MuiInput-root": {
        width: "100%",
        padding: 0,
        borderRadius: "4px",
      },
      ".fullScreenGrid .datagrid-toolbar .DataGrid-SearchBar .MuiInput-root:before, .fullScreenGrid .datagrid-toolbar .DataGrid-SearchBar .MuiInput-root:after":
        {
          display: "none",
        },
      ".datagrid-PageToolbar": {
        borderBottom: "solid 1px var(--bluegrey-500)",
      },
      ".dg-filter": {
        '.MuiButtonBase-root .MuiButton-startIcon, .MuiButtonBase-root .MuiBadge-badge':{
          textIndent:'0'
        },
        [theme.breakpoints.down("sm")]: {
          // '& .MuiButtonBase-root .MuiButton-startIcon':{
          //   display: 'none',
          // }
        },
      },
      ".MuiDataGrid-root .datagrid-toolbar-compact":{
        height: "40px",
        minHeight: "40px",
        padding:"4px 16px"
      },
      ".buyer-linked-drawer>.MuiPaper-root": {
        backgroundColor: "var(--bg-white)",
        minWidth: 360,
        maxWidth: 360,
        top: 0,
        height: "calc(100vh)",
        zIndex: 99,
      },
      ".buyer-linked-drawer .drawerinner_content": {
        flex: "1 1 auto",
        padding: "8px 8px",
        //height: 'calc(100vh - 90px)',
        height: "100%",
        maxHeight: "100%",
        display: "inline-block !important",
        backgroundColor: "var(--grey-100)",
        overflowY: "auto",
      },
      "@media screen and (max-width: 768px)": {
        ".datagrid-toolbar": {
          display: "block",
        },

        ".datagrid-toolbar .toolbar-right": {
          // display: 'block',
          //borderTop: `solid 1px var(--bluegrey-500)`,
          margin: "0 0",
          // padding: '8px 16px 0 16px'
        },
      },
      "@media screen and (max-width: 599px)": {
        ".datagrid-toolbar .toolbar-right": {
          display: "flex",
          },
        ".datagrid-toolbar .toolbar-right .MuiDateRangePickerInput-root, .datagrid-toolbar .toolbar-right .MuiTextField-root":
          {
            width: "100%",
          },
        ".GridFooterContainerInvoice": {
          flexDirection: "column",
          paddingTop: "14px",
        },
        ".dg-filter .MuiButtonBase-root": {
          textIndent: "-9999px",
          minWidth: "40px",
        },
        ".dg-filter .MuiButtonBase-root .MuiButton-startIcon": {
          marginRight: "0",
          marginLeft: "0",
        },
      },
      ".toolbar-right .MuiDateRangePickerInput-root .MuiInputBase-input": {
        letterSpacing: "normal",
      },
      ".DataGFullScreen-wrap .MuiDataGrid-pinnedColumnHeaders": {
        backgroundColor: "#F6F8FB",
      },
      ".DataGFullScreen-wrap .MuiDataGrid-pinnedColumns": {
        backgroundColor: "#fff",
      },
      ".DataGFullScreen-wrap .MuiDataGrid-row, .MasterDataG .MuiDataGrid-row": {
        backgroundColor: "#fff",
      },
      ".RangeSelect .MuiSelect-select": {
        padding: "5px",
      },
      ".DataGrid-pg-menu": {
        display: "flex",
      },
      ".DataGrid-pg-menu li a": {
        fontSize: "14px",
        fontWeight: "600",
        color: "var(--text-primary)",
        textDecoration: "none",
        padding: "0 16px 6px 16px",
      },
      ".DataGrid-pg-menu li a.active": {
        borderBottom: "1px solid var(--primary-500)",
      },
      ".datagrid-toolbar .datagrid-search .MuiInput-root::before": {
        border: "none",
      },
      ".datagrid-search .MuiSvgIcon-root": {
        color: "#3c4d62",
      },
      ".dg-filter .date-range-select": {
        padding: "4px 8px",
        borderColor: "var(--grey-50)",
      },
      ".MuiDataGrid-columnHeader .MuiDataGrid-columnSeparator": {
        color: "var(--bluegrey-500) !important",
      },
      ".mainleft-menu > .MuiListItem-root > a.MuiButtonBase-root": {
        whiteSpace: "nowrap",
      },
      ".open .mainleft-menu>.MuiCollapse-root .MuiCollapse-wrapper": {
        position: "relative",
        paddingLeft: "28px",
      },
      ".open .mainleft-menu>.MuiCollapse-root .MuiCollapse-wrapper:before": {
        content: '""',
        position: "absolute",
        width: "2px",
        height: "calc(100% - 4px)",
        background: "rgba(166, 193, 211, 0.4)",
        left: "28px",
      },
      ".mainleft-menu ul.MuiList-root": {
        marginLeft: "18px",
      },
      ".mainleft-menu ul.MuiList-root ul": {
        marginLeft: "10px",
      },
      ".mainleft-menu ul.MuiList-root .MuiListItemIcon-root": {
        display: "none",
      },
      ".mainleft-menu .MuiListItem-root a.MuiButtonBase-root:hover, .mainleft-menu .MuiListItemButton-root.Mui-selected, .mainleft-menu .MuiListItem-root.Mui-selected, .popover-menu ul.MuiList-root li a:hover, .popover-menu ul.MuiList-root li a.Mui-selected":
        {
          backgroundColor: "#fff",
          color: "#096bef",
        },
      ".mainleft-menu .MuiListItem-root a.MuiButtonBase-root:hover svg, .mainleft-menu .MuiListItemButton-root.Mui-selected svg, .mainleft-menu .MuiListItem-root.Mui-selected svg, .popover-menu ul.MuiList-root li a.Mui-selected svg":
        {
          fill: "#096bef",
        },
      ".popover-menu ul ul.MuiList-root li a": {
        padding: "5px 15px 5px 22px",
      },
      ".popover-menu .MuiCollapse-root": {
        position: "relative",
        paddingLeft: "25px",
      },
      ".popover-menu .MuiCollapse-root:before": {
        content: '""',
        position: "absolute",
        width: "2px",
        height: "calc(100% - 4px)",
        background: "rgba(166, 193, 211, 0.4)",
        left: "25px",
        zIndex: "99",
      },
      ".form-wrapper .TextLabel": {
        fontSize: "14px",
        color: "var(--grey-500)",
        textTransform: "uppercase",
        marginBottom: "5px",
      },
      ".CardHeader .MuiTypography-h5": {
        fontSize: "14px",
        fontWeight: "600",
        textTransform: "uppercase",
      },
      ".CardLevel": {
        position: "relative",
      },
      ".CardLevel:before": {
        height: "1px",
        width: "calc(100% - 100px)",
        content: '""',
        background: "var(--grey-400)",
        position: "absolute",
        top: "50%",
        left: 0,
        right: 0,
        margin: "0 auto",
      },
      ".Level-CardBox .Level-ApprovDtl": {
        padding: "0",
      },
      ".Level-ApprovDtl ul li": {
        padding: "0",
        alignItems: "center",
      },
      ".Level-ApprovDtl ul li .MuiListItemAvatar-root": {
        minWidth: "32px",
        marginTop: "0",
      },
      ".Level-ApprovDtl ul li .MuiAvatar-root": {
        width: "32px",
        height: "32px",
        marginTop: "0",
        marginRight: "10px",
        backgroundColor: "#6e8dfa",
      },
      ".Level-ApprovDtl ul li .MuiTypography-root": {
        fontSize: "13px",
        fontWeight: "600",
      },
      ".Popover-ApprovDtl ul li .mailId": {
        fontSize: "12px",
        fontWeight: "400",
        display: "block",
        color: "var(--bluegrey-700)",
      },
      ".VendorGroupHeader": {
        position: "sticky",
        top: "65px",
        zIndex: "11",
        width: "100%",
        left: "0",
        right: "0",
      },
      ".vendorInfoBadge>:not(style)+:not(style)": {
        marginLeft: "5px !important",
      },
      ".blink_me": {
        animation: "blinker 1s linear infinite",
        color: "var(--success-900)",
      },
      "@keyframes blinker": {
        "50%": {
          opacity: 0,
        },
      },
      "#sidebarActive":{
        width:"calc(100% - 64px)",
        "@media screen and (max-width: 600px)": {
          width:"100%"
        }
      },
      ".open #sidebarActive": {
        width:"calc(100% - 240px)"
      },
      ".fullScreenGrid .datagrid-toolbar .DG-SearchBar-Filled": {
        background: "var(--grey-100)",
        borderRadius: "50px",
        padding: "1px 8px 1px 12px",
        border: "1px solid var(--grey-300)",
      },
      ".MuiDialog-root .MuiDataGrid-panelWrapper .MuiDataGrid-columnsManagement, .MuiDialog-root .MuiDataGrid-panelWrapper .MuiDataGrid-panelContent": {
        maxHeight: "250px"        
      }
    })}
  />
);
